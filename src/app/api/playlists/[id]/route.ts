import { NextRequest, NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { playlists } from "@/db/schema";
import { requireApiAuth } from "@/lib/auth-guard";
import { getPlaylistDetailForUser } from "@/lib/queries";

const updateSchema = z.object({
  name: z.string().trim().min(1).max(160),
  description: z.string().trim().max(500).nullable().optional(),
});

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  const { id } = await context.params;
  const playlistId = Number(id);
  if (!Number.isInteger(playlistId) || playlistId <= 0) {
    return NextResponse.json({ error: "Invalid playlist ID" }, { status: 400 });
  }

  const detail = await getPlaylistDetailForUser(playlistId, session.user.id);
  if (!detail) {
    return NextResponse.json({ error: "Playlist tidak ditemukan" }, { status: 404 });
  }
  return NextResponse.json({ playlist: detail });
}

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  const { id } = await context.params;
  const playlistId = Number(id);
  if (!Number.isInteger(playlistId) || playlistId <= 0) {
    return NextResponse.json({ error: "Invalid playlist ID" }, { status: 400 });
  }

  const json = await request.json().catch(() => null);
  const parsed = updateSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
      { status: 400 }
    );
  }

  const [updated] = await db
    .update(playlists)
    .set({
      name: parsed.data.name,
      description: parsed.data.description ?? null,
    })
    .where(and(eq(playlists.id, playlistId), eq(playlists.userId, session.user.id)));

  if (updated.affectedRows === 0) {
    return NextResponse.json({ error: "Playlist tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  const { id } = await context.params;
  const playlistId = Number(id);
  if (!Number.isInteger(playlistId) || playlistId <= 0) {
    return NextResponse.json({ error: "Invalid playlist ID" }, { status: 400 });
  }

  const [deleted] = await db
    .delete(playlists)
    .where(and(eq(playlists.id, playlistId), eq(playlists.userId, session.user.id)));

  if (deleted.affectedRows === 0) {
    return NextResponse.json({ error: "Playlist tidak ditemukan" }, { status: 404 });
  }

  return NextResponse.json({ deleted: true });
}
