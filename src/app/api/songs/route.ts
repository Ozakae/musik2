import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { parseBuffer } from "music-metadata";
import { z } from "zod";
import { db } from "@/db";
import { albumSongs, artists, songs } from "@/db/schema";
import { requireApiAdmin } from "@/lib/auth-guard";
import { getSongsWithDetails } from "@/lib/queries";
import { getStorageProvider } from "@/lib/storage";

export const runtime = "nodejs";

const createSongSchema = z.object({
  title: z.string().trim().min(1, "Judul lagu wajib diisi").max(200),
  artistName: z.string().trim().min(1, "Nama artis wajib diisi").max(160),
  genreId: z.coerce.number().int().positive("Genre wajib dipilih"),
  albumIds: z.array(z.coerce.number().int().positive()).optional().default([]),
});

async function getOrCreateArtistId(name: string): Promise<number> {
  const trimmed = name.trim();
  const existing = await db.query.artists.findFirst({
    where: eq(artists.name, trimmed),
  });
  if (existing) return existing.id;
  const [inserted] = await db.insert(artists).values({ name: trimmed });
  return Number(inserted.insertId);
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const q = searchParams.get("q") ?? undefined;
  const genre = searchParams.get("genre") ?? undefined;

  const list = await getSongsWithDetails({ q, genreSlug: genre });
  return NextResponse.json({ songs: list });
}

export async function POST(request: NextRequest) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  try {
    const formData = await request.formData();
    const rawAlbumIds = formData
      .getAll("albumIds")
      .map((v) => String(v).trim())
      .filter(Boolean);

    const parsed = createSongSchema.safeParse({
      title: formData.get("title"),
      artistName: formData.get("artistName"),
      genreId: formData.get("genreId"),
      albumIds: rawAlbumIds,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data lagu tidak valid" },
        { status: 400 }
      );
    }

    const audioFile = formData.get("file");
    if (!(audioFile instanceof File) || audioFile.size === 0) {
      return NextResponse.json(
        { error: "File audio atau video MV wajib diunggah." },
        { status: 400 }
      );
    }

    const storage = getStorageProvider();
    const savedMedia = await storage.saveFile(audioFile, "audio");

    let coverUrl: string | null = null;
    const coverFile = formData.get("cover");
    if (coverFile instanceof File && coverFile.size > 0) {
      const savedCover = await storage.saveFile(coverFile, "covers");
      coverUrl = savedCover.url;
    }

    let durationSec: number | null = null;
    try {
      const meta = await parseBuffer(savedMedia.buffer, savedMedia.mimeType, {
        duration: true,
      });
      if (meta.format.duration && Number.isFinite(meta.format.duration)) {
        durationSec = Math.round(meta.format.duration);
      }
    } catch {
      durationSec = null;
    }

    const artistId = await getOrCreateArtistId(parsed.data.artistName);

    const [inserted] = await db.insert(songs).values({
      title: parsed.data.title,
      artistId,
      genreId: parsed.data.genreId,
      fileUrl: savedMedia.url,
      coverUrl,
      mimeType: savedMedia.mimeType,
      hasVideo: savedMedia.hasVideo,
      durationSec,
    });

    const songId = Number(inserted.insertId);
    if (parsed.data.albumIds.length > 0) {
      for (const albumId of parsed.data.albumIds) {
        await db
          .insert(albumSongs)
          .values({ albumId, songId, trackOrder: 0 })
          .onDuplicateKeyUpdate({ set: { songId } });
      }
    }

    const all = await getSongsWithDetails();
    const created = all.find((s) => s.id === songId);

    return NextResponse.json({ song: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal mengunggah lagu.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
