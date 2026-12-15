import { requireAuth } from "@/lib/auth-guard";
import { getUserPlaylists } from "@/lib/queries";
import { PlaylistsClient } from "@/components/playlist/playlists-client";

export const dynamic = "force-dynamic";

export default async function PlaylistsPage() {
  const session = await requireAuth("/login?redirect=/playlists");
  const playlists = await getUserPlaylists(session.user.id);

  return <PlaylistsClient initialPlaylists={playlists} />;
}
