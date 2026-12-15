import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { albums, artists } from "@/db/schema";
import { requireApiAdmin } from "@/lib/auth-guard";
import { getAlbumsWithSummary } from "@/lib/queries";
import { getStorageProvider } from "@/lib/storage";

export const runtime = "nodejs";

const createAlbumSchema = z.object({
  title: z.string().trim().min(1, "Nama album wajib diisi").max(200),
  artistName: z.string().trim().min(1, "Nama artis wajib diisi").max(160),
  releaseYear: z.coerce.number().int().min(1900).max(2100).optional().nullable(),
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
  const list = await getAlbumsWithSummary(q);
  return NextResponse.json({ albums: list });
}

export async function POST(request: NextRequest) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  try {
    const formData = await request.formData();
    const rawYear = formData.get("releaseYear");

    const parsed = createAlbumSchema.safeParse({
      title: formData.get("title"),
      artistName: formData.get("artistName"),
      releaseYear: rawYear ? Number(rawYear) : null,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data album tidak valid" },
        { status: 400 }
      );
    }

    let coverUrl: string | null = null;
    const coverFile = formData.get("cover");
    if (coverFile instanceof File && coverFile.size > 0) {
      const storage = getStorageProvider();
      const savedCover = await storage.saveFile(coverFile, "covers");
      coverUrl = savedCover.url;
    }

    const artistId = await getOrCreateArtistId(parsed.data.artistName);
    const [inserted] = await db.insert(albums).values({
      title: parsed.data.title,
      artistId,
      coverUrl,
      releaseYear: parsed.data.releaseYear ?? null,
    });

    const albumId = Number(inserted.insertId);
    const all = await getAlbumsWithSummary();
    const created = all.find((a) => a.id === albumId);

    return NextResponse.json({ album: created }, { status: 201 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal membuat album.";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
