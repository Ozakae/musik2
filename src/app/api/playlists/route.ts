import { NextRequest, NextResponse } from "next/server";
import { eq, inArray } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { playlists, playlistSongs } from "@/db/schema";
import { requireApiAuth } from "@/lib/auth-guard";
import { getUserPlaylists } from "@/lib/queries";

const createSchema = z.object({
  name: z.string().trim().min(1, "Nama playlist wajib diisi").max(160),
  description: z.string().trim().max(500).nullable().optional(),
});

export async function GET(request: NextRequest) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  const list = await getUserPlaylists(session.user.id);
  const songIdParam = Number(new URL(request.url).searchParams.get("songId"));

  let memberPlaylistIds: number[] = [];
  if (Number.isInteger(songIdParam) && songIdParam > 0 && list.length > 0) {
    const rows = await db
      .select({ playlistId: playlistSongs.playlistId })
      .from(playlistSongs)
      .where(
        inArray(
          playlistSongs.playlistId,
          list.map((p) => p.id)
        )
      );
    const matching = await db
      .select({ playlistId: playlistSongs.playlistId })
      .from(playlistSongs)
      .where(eq(playlistSongs.songId, songIdParam));
    const userPlaylistSet = new Set(rows.map((r) => r.playlistId));
    memberPlaylistIds = matching
      .map((m) => m.playlistId)
      .filter((id) => userPlaylistSet.has(id));
  }

  return NextResponse.json({ playlists: list, memberPlaylistIds });
}

export async function POST(request: NextRequest) {
  const { session, error } = await requireApiAuth();
  if (error) return error;

  const json = await request.json().catch(() => null);
  const parsed = createSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Data playlist tidak valid" },
      { status: 400 }
    );
  }

  const [inserted] = await db.insert(playlists).values({
    name: parsed.data.name,
    description: parsed.data.description ?? null,
    userId: session.user.id,
  });

  const list = await getUserPlaylists(session.user.id);
  const created = list.find((p) => p.id === Number(inserted.insertId));
  return NextResponse.json({ playlist: created }, { status: 201 });
}
