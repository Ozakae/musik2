import { notFound } from "next/navigation";
import { getAlbumDetailById } from "@/lib/queries";
import { AlbumDetailClient } from "@/components/music/album-detail-client";

export const dynamic = "force-dynamic";

export default async function AlbumDetailPage(context: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await context.params;
  const albumId = Number(id);
  if (!Number.isInteger(albumId) || albumId <= 0) {
    notFound();
  }

  const album = await getAlbumDetailById(albumId);
  if (!album) {
    notFound();
  }

  return <AlbumDetailClient album={album} />;
}
