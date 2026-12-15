import { NextRequest, NextResponse } from "next/server";
import { and, eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { playlists, playlistSongs } from "@/db/schema";
import { requireApiAuth } from "@/lib/auth-guard";

const addSongsSchema = z.object({
  songId: z.coerce.number().int().positive(),
  playlistIds: z.array(z.coerce.number().int().positive()).optional(),
});

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  const { id } = await context.params;
  const routePlaylistId = Number(id);

  const json = await request.json().catch(() => null);
  const parsed = addSongsSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json({ error: "Payload tidak valid" }, { status: 400 });
  }

  const targetIds = parsed.data.playlistIds?.length
    ? parsed.data.playlistIds
    : [routePlaylistId];

  const owned = await db
    .select({ id: playlists.id })
    .from(playlists)
    .where(
      and(eq(playlists.userId, session.user.id), inArray(playlists.id, targetIds))
    );

  if (owned.length === 0) {
    return NextResponse.json({ error: "Playlist tidak ditemukan" }, { status: 404 });
  }

  for (const pl of owned) {
    await db
      .insert(playlistSongs)
      .values({ playlistId: pl.id, songId: parsed.data.songId })
      .onDuplicateKeyUpdate({ set: { songId: parsed.data.songId } });
  }

  return NextResponse.json({ ok: true, count: owned.length });
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  const { id } = await context.params;
  const playlistId = Number(id);
  const songId = Number(new URL(request.url).searchParams.get("songId"));

  if (!Number.isInteger(playlistId) || !Number.isInteger(songId) || songId <= 0) {
    return NextResponse.json({ error: "Invalid IDs" }, { status: 400 });
  }

  const owned = await db.query.playlists.findFirst({
    where: and(eq(playlists.id, playlistId), eq(playlists.userId, session.user.id)),
  });
  if (!owned) {
    return NextResponse.json({ error: "Playlist tidak ditemukan" }, { status: 404 });
  }

  await db
    .delete(playlistSongs)
    .where(
      and(
        eq(playlistSongs.playlistId, playlistId),
        eq(playlistSongs.songId, songId)
      )
    );

  return NextResponse.json({ deleted: true });
}
