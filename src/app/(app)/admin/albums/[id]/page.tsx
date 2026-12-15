import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth-guard";
import { getAlbumDetailById, getSongsWithDetails } from "@/lib/queries";
import { AdminAlbumDetailClient } from "@/components/admin/admin-album-detail-client";

export const dynamic = "force-dynamic";

export default async function AdminAlbumDetailPage(context: {
  params: Promise<{ id: string }>;
}) {
  await requireAdmin();

  const { id } = await context.params;
  const albumId = Number(id);
  if (!Number.isInteger(albumId) || albumId <= 0) {
    notFound();
  }

  const [album, allSongs] = await Promise.all([
    getAlbumDetailById(albumId),
    getSongsWithDetails(),
  ]);

  if (!album) {
    notFound();
  }

  return <AdminAlbumDetailClient album={album} allSongs={allSongs} />;
}
