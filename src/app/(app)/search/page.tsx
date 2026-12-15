import {
  getAllGenres,
  getAlbumsWithSummary,
  getSongsWithDetails,
} from "@/lib/queries";
import { SearchClient } from "@/components/music/search-client";

export const dynamic = "force-dynamic";

export default async function SearchPage() {
  const [songs, albums, genres] = await Promise.all([
    getSongsWithDetails(),
    getAlbumsWithSummary(),
    getAllGenres(),
  ]);

  return (
    <SearchClient
      initialSongs={songs}
      initialAlbums={albums}
      genres={genres}
    />
  );
}
