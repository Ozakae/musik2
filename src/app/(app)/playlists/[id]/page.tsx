import { notFound } from "next/navigation";
import { requireAuth } from "@/lib/auth-guard";
import { getPlaylistDetailForUser } from "@/lib/queries";
import { PlaylistDetailClient } from "@/components/playlist/playlist-detail-client";

export const dynamic = "force-dynamic";

export default async function PlaylistDetailPage(context: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await context.params;
  const playlistId = Number(id);
  if (!Number.isInteger(playlistId) || playlistId <= 0) {
    notFound();
  }

  const session = await requireAuth(`/login?redirect=/playlists/${playlistId}`);
  const playlist = await getPlaylistDetailForUser(playlistId, session.user.id);
  if (!playlist) {
    notFound();
  }

  return <PlaylistDetailClient initialPlaylist={playlist} />;
}
