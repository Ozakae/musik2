import { getAlbumsWithSummary, getSongsWithDetails } from "@/lib/queries";
import { HomeCatalogClient } from "@/components/music/home-catalog-client";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [songs, albums] = await Promise.all([
    getSongsWithDetails(),
    getAlbumsWithSummary(),
  ]);

  return <HomeCatalogClient songs={songs} albums={albums} />;
}
