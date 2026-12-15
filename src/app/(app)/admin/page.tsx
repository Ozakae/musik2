import { sql } from "drizzle-orm";
import { db } from "@/db";
import { artists } from "@/db/schema";
import { requireAdmin } from "@/lib/auth-guard";
import {
  getAllGenres,
  getAlbumsWithSummary,
  getSongsWithDetails,
} from "@/lib/queries";
import { AdminStudioClient } from "@/components/admin/admin-studio-client";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  await requireAdmin();

  const [songs, albums, genres, artistCountRows] = await Promise.all([
    getSongsWithDetails(),
    getAlbumsWithSummary(),
    getAllGenres(),
    db.select({ count: sql<number>`count(*)` }).from(artists),
  ]);

  return (
    <AdminStudioClient
      initialSongs={songs}
      initialAlbums={albums}
      initialGenres={genres}
      artistCount={Number(artistCountRows[0]?.count ?? 0)}
    />
  );
}
