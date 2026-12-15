import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { albumSongs } from "@/db/schema";
import { requireApiAdmin } from "@/lib/auth-guard";

const bodySchema = z.object({
  songIds: z.array(z.coerce.number().int().positive()).min(1),
});

export async function POST(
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

  const json = await request.json().catch(() => null);
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "songIds wajib diisi" }, { status: 400 });
  }

  for (const songId of parsed.data.songIds) {
    await db
      .insert(albumSongs)
      .values({ albumId, songId, trackOrder: 0 })
      .onDuplicateKeyUpdate({ set: { songId } });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const { id } = await context.params;
  const albumId = Number(id);
  const songId = Number(new URL(request.url).searchParams.get("songId"));

  if (!Number.isInteger(albumId) || !Number.isInteger(songId) || songId <= 0) {
    return NextResponse.json({ error: "Invalid IDs" }, { status: 400 });
  }

  await db
    .delete(albumSongs)
    .where(and(eq(albumSongs.albumId, albumId), eq(albumSongs.songId, songId)));

  return NextResponse.json({ deleted: true });
}
