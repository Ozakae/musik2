import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { albums, artists } from "@/db/schema";
import { requireApiAdmin } from "@/lib/auth-guard";
import { getAlbumDetailById, getAlbumsWithSummary } from "@/lib/queries";
import { getStorageProvider } from "@/lib/storage";

export const runtime = "nodejs";

const updateAlbumSchema = z.object({
  title: z.string().trim().min(1).max(200),
  artistName: z.string().trim().min(1).max(160),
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

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const albumId = Number(id);
  if (!Number.isInteger(albumId) || albumId <= 0) {
    return NextResponse.json({ error: "Invalid album ID" }, { status: 400 });
  }
  const album = await getAlbumDetailById(albumId);
  if (!album) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  return NextResponse.json({ album });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  const albumId = Number(id);
  if (!Number.isInteger(albumId) || albumId <= 0) {
    return NextResponse.json({ error: "Invalid album ID" }, { status: 400 });
  }

  const existing = await db.query.albums.findFirst({
    where: eq(albums.id, albumId),
  });
  if (!existing) {
    return NextResponse.json({ error: "Album tidak ditemukan" }, { status: 404 });
  }

  try {
    const formData = await request.formData();
    const rawYear = formData.get("releaseYear");

    const parsed = updateAlbumSchema.safeParse({
      title: formData.get("title"),
      artistName: formData.get("artistName"),
      releaseYear: rawYear ? Number(rawYear) : null,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }

    let nextCoverUrl = existing.coverUrl;
    const coverFile = formData.get("cover");
    if (coverFile instanceof File && coverFile.size > 0) {
      const storage = getStorageProvider();
      const savedCover = await storage.saveFile(coverFile, "covers");
      await storage.deleteFile(existing.coverUrl ?? "");
      nextCoverUrl = savedCover.url;
    }

    const artistId = await getOrCreateArtistId(parsed.data.artistName);

    await db
      .update(albums)
      .set({
        title: parsed.data.title,
        artistId,
        coverUrl: nextCoverUrl,
        releaseYear: parsed.data.releaseYear ?? null,
      })
      .where(eq(albums.id, albumId));

    const all = await getAlbumsWithSummary();
    const updated = all.find((a) => a.id === albumId);
    return NextResponse.json({ album: updated });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Gagal memperbarui album.";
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
  const albumId = Number(id);
  if (!Number.isInteger(albumId) || albumId <= 0) {
    return NextResponse.json({ error: "Invalid album ID" }, { status: 400 });
  }

  const existing = await db.query.albums.findFirst({
    where: eq(albums.id, albumId),
  });
  if (!existing) {
    return NextResponse.json({ error: "Album tidak ditemukan" }, { status: 404 });
  }

  const storage = getStorageProvider();
  await storage.deleteFile(existing.coverUrl ?? "");

  await db.delete(albums).where(eq(albums.id, albumId));
  return NextResponse.json({ deleted: true });
}
