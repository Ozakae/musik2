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

const updateSongSchema = z.object({
  title: z.string().trim().min(1).max(200),
  artistName: z.string().trim().min(1).max(160),
  genreId: z.coerce.number().int().positive(),
  albumIds: z.array(z.coerce.number().int().positive()).optional(),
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

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const songId = Number(id);
  if (!Number.isInteger(songId) || songId <= 0) {
    return NextResponse.json({ error: "Invalid song ID" }, { status: 400 });
  }
  const all = await getSongsWithDetails();
  const song = all.find((s) => s.id === songId);
  if (!song) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ song });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  const songId = Number(id);
  if (!Number.isInteger(songId) || songId <= 0) {
    return NextResponse.json({ error: "Invalid song ID" }, { status: 400 });
  }

  const existing = await db.query.songs.findFirst({
    where: eq(songs.id, songId),
  });
  if (!existing) {
    return NextResponse.json({ error: "Lagu tidak ditemukan" }, { status: 404 });
  }

  try {
    const formData = await request.formData();
    const hasAlbumField = formData.has("albumIdsProvided");
    const rawAlbumIds = formData
      .getAll("albumIds")
      .map((v) => String(v).trim())
      .filter(Boolean);

    const parsed = updateSongSchema.safeParse({
      title: formData.get("title"),
      artistName: formData.get("artistName"),
      genreId: formData.get("genreId"),
      albumIds: hasAlbumField ? rawAlbumIds : undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }

    const storage = getStorageProvider();
    let nextFileUrl = existing.fileUrl;
    let nextMime = existing.mimeType;
    let nextHasVideo = existing.hasVideo;
    let nextDuration = existing.durationSec;

    const audioFile = formData.get("file");
    if (audioFile instanceof File && audioFile.size > 0) {
      const savedMedia = await storage.saveFile(audioFile, "audio");
      await storage.deleteFile(existing.fileUrl);
      nextFileUrl = savedMedia.url;
      nextMime = savedMedia.mimeType;
      nextHasVideo = savedMedia.hasVideo;
      try {
        const meta = await parseBuffer(savedMedia.buffer, savedMedia.mimeType, {
          duration: true,
        });
        if (meta.format.duration && Number.isFinite(meta.format.duration)) {
          nextDuration = Math.round(meta.format.duration);
        }
      } catch {
        // keep previous or null
      }
    }

    let nextCoverUrl = existing.coverUrl;
    const coverFile = formData.get("cover");
    if (coverFile instanceof File && coverFile.size > 0) {
      const savedCover = await storage.saveFile(coverFile, "covers");
      await storage.deleteFile(existing.coverUrl ?? "");
      nextCoverUrl = savedCover.url;
    }

    const artistId = await getOrCreateArtistId(parsed.data.artistName);

    await db
      .update(songs)
      .set({
        title: parsed.data.title,
        artistId,
        genreId: parsed.data.genreId,
        fileUrl: nextFileUrl,
        coverUrl: nextCoverUrl,
        mimeType: nextMime,
        hasVideo: nextHasVideo,
        durationSec: nextDuration,
      })
      .where(eq(songs.id, songId));

    if (parsed.data.albumIds !== undefined) {
      await db.delete(albumSongs).where(eq(albumSongs.songId, songId));
      for (const albumId of parsed.data.albumIds) {
        await db
          .insert(albumSongs)
          .values({ albumId, songId, trackOrder: 0 })
          .onDuplicateKeyUpdate({ set: { songId } });
      }
    }

    const all = await getSongsWithDetails();
    const updated = all.find((s) => s.id === songId);
    return NextResponse.json({ song: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui lagu.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  const songId = Number(id);
  if (!Number.isInteger(songId) || songId <= 0) {
    return NextResponse.json({ error: "Invalid song ID" }, { status: 400 });
  }

  const existing = await db.query.songs.findFirst({
    where: eq(songs.id, songId),
  });
  if (!existing) {
    return NextResponse.json({ error: "Lagu tidak ditemukan" }, { status: 404 });
  }

  const storage = getStorageProvider();
  await Promise.all([
    storage.deleteFile(existing.fileUrl),
    storage.deleteFile(existing.coverUrl ?? ""),
  ]);

  await db.delete(songs).where(eq(songs.id, songId));
  return NextResponse.json({ deleted: true });
}
