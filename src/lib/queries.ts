import { desc, eq, like, or, asc, inArray } from "drizzle-orm";
import { db } from "@/db";
import {
  albums,
  albumSongs,
  artists,
  genres,
  playlists,
  playlistSongs,
  songs,
} from "@/db/schema";
import type {
  AlbumDetail,
  AlbumSummary,
  GenreItem,
  PlaylistDetail,
  PlaylistSummary,
  Track,
} from "@/types/music";

export async function getAllGenres(): Promise<GenreItem[]> {
  return db
    .select({ id: genres.id, name: genres.name, slug: genres.slug })
    .from(genres)
    .orderBy(asc(genres.name));
}

export async function getSongsWithDetails(options?: {
  q?: string;
  genreSlug?: string;
}): Promise<Track[]> {
  const q = options?.q?.trim() ?? "";
  const genreSlug = options?.genreSlug?.trim() ?? "";

  const rows = await db
    .select({
      id: songs.id,
      title: songs.title,
      artistId: songs.artistId,
      artistName: artists.name,
      genreId: songs.genreId,
      genreName: genres.name,
      genreSlug: genres.slug,
      fileUrl: songs.fileUrl,
      coverUrl: songs.coverUrl,
      mimeType: songs.mimeType,
      hasVideo: songs.hasVideo,
      durationSec: songs.durationSec,
      playCount: songs.playCount,
      accentColor: songs.accentColor,
    })
    .from(songs)
    .innerJoin(artists, eq(songs.artistId, artists.id))
    .innerJoin(genres, eq(songs.genreId, genres.id))
    .where(
      q
        ? or(like(songs.title, `%${q}%`), like(artists.name, `%${q}%`))
        : undefined
    )
    .orderBy(desc(songs.id));

  const filtered = genreSlug
    ? rows.filter((r) => r.genreSlug === genreSlug)
    : rows;

  if (filtered.length === 0) return [];

  const songIds = filtered.map((r) => r.id);
  const albumLinks = await db
    .select({
      songId: albumSongs.songId,
      albumId: albums.id,
      albumTitle: albums.title,
    })
    .from(albumSongs)
    .innerJoin(albums, eq(albumSongs.albumId, albums.id))
    .where(inArray(albumSongs.songId, songIds));

  const albumMap = new Map<number, { ids: number[]; titles: string[] }>();
  for (const link of albumLinks) {
    const entry = albumMap.get(link.songId) ?? { ids: [], titles: [] };
    entry.ids.push(link.albumId);
    entry.titles.push(link.albumTitle);
    albumMap.set(link.songId, entry);
  }

  return filtered.map((r) => {
    const linked = albumMap.get(r.id);
    return {
      id: r.id,
      title: r.title,
      artistId: r.artistId,
      artistName: r.artistName,
      genreId: r.genreId,
      genreName: r.genreName,
      fileUrl: r.fileUrl,
      coverUrl: r.coverUrl,
      mimeType: r.mimeType,
      hasVideo: r.hasVideo,
      durationSec: r.durationSec,
      playCount: r.playCount,
      accentColor: r.accentColor,
      albumIds: linked?.ids ?? [],
      albumTitles: linked?.titles ?? [],
    };
  });
}

export async function getAlbumsWithSummary(q?: string): Promise<AlbumSummary[]> {
  const search = q?.trim() ?? "";

  const albumRows = await db
    .select({
      id: albums.id,
      title: albums.title,
      artistId: albums.artistId,
      artistName: artists.name,
      coverUrl: albums.coverUrl,
      releaseYear: albums.releaseYear,
      accentColor: albums.accentColor,
    })
    .from(albums)
    .innerJoin(artists, eq(albums.artistId, artists.id))
    .where(
      search
        ? or(like(albums.title, `%${search}%`), like(artists.name, `%${search}%`))
        : undefined
    )
    .orderBy(desc(albums.id));

  if (albumRows.length === 0) return [];

  const links = await db
    .select({ albumId: albumSongs.albumId })
    .from(albumSongs)
    .where(
      inArray(
        albumSongs.albumId,
        albumRows.map((a) => a.id)
      )
    );

  const countMap = new Map<number, number>();
  for (const l of links) {
    countMap.set(l.albumId, (countMap.get(l.albumId) ?? 0) + 1);
  }

  return albumRows.map((a) => ({
    ...a,
    trackCount: countMap.get(a.id) ?? 0,
  }));
}

export async function getAlbumDetailById(albumId: number): Promise<AlbumDetail | null> {
  const [albumRow] = await db
    .select({
      id: albums.id,
      title: albums.title,
      artistId: albums.artistId,
      artistName: artists.name,
      coverUrl: albums.coverUrl,
      releaseYear: albums.releaseYear,
      accentColor: albums.accentColor,
    })
    .from(albums)
    .innerJoin(artists, eq(albums.artistId, artists.id))
    .where(eq(albums.id, albumId))
    .limit(1);

  if (!albumRow) return null;

  const trackRows = await db
    .select({
      id: songs.id,
      title: songs.title,
      artistId: songs.artistId,
      artistName: artists.name,
      genreId: songs.genreId,
      genreName: genres.name,
      fileUrl: songs.fileUrl,
      coverUrl: songs.coverUrl,
      mimeType: songs.mimeType,
      hasVideo: songs.hasVideo,
      durationSec: songs.durationSec,
      playCount: songs.playCount,
      accentColor: songs.accentColor,
    })
    .from(albumSongs)
    .innerJoin(songs, eq(albumSongs.songId, songs.id))
    .innerJoin(artists, eq(songs.artistId, artists.id))
    .innerJoin(genres, eq(songs.genreId, genres.id))
    .where(eq(albumSongs.albumId, albumId))
    .orderBy(asc(albumSongs.trackOrder), desc(songs.id));

  return {
    ...albumRow,
    trackCount: trackRows.length,
    tracks: trackRows.map((t) => ({
      ...t,
      albumIds: [albumRow.id],
      albumTitles: [albumRow.title],
    })),
  };
}

export async function getUserPlaylists(userId: string): Promise<PlaylistSummary[]> {
  const rows = await db
    .select()
    .from(playlists)
    .where(eq(playlists.userId, userId))
    .orderBy(desc(playlists.id));

  if (rows.length === 0) return [];

  const links = await db
    .select({
      playlistId: playlistSongs.playlistId,
      coverUrl: songs.coverUrl,
    })
    .from(playlistSongs)
    .innerJoin(songs, eq(playlistSongs.songId, songs.id))
    .where(
      inArray(
        playlistSongs.playlistId,
        rows.map((r) => r.id)
      )
    )
    .orderBy(desc(playlistSongs.addedAt));

  const metaMap = new Map<number, { count: number; covers: string[] }>();
  for (const link of links) {
    const entry = metaMap.get(link.playlistId) ?? { count: 0, covers: [] };
    entry.count += 1;
    if (link.coverUrl && entry.covers.length < 4) {
      entry.covers.push(link.coverUrl);
    }
    metaMap.set(link.playlistId, entry);
  }

  return rows.map((p) => {
    const meta = metaMap.get(p.id);
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      userId: p.userId,
      trackCount: meta?.count ?? 0,
      coverUrls: meta?.covers ?? [],
      createdAt: p.createdAt.toISOString(),
    };
  });
}

export async function getPlaylistDetailForUser(
  playlistId: number,
  userId: string
): Promise<PlaylistDetail | null> {
  const [pl] = await db
    .select()
    .from(playlists)
    .where(eq(playlists.id, playlistId))
    .limit(1);

  if (!pl || pl.userId !== userId) return null;

  const trackRows = await db
    .select({
      id: songs.id,
      title: songs.title,
      artistId: songs.artistId,
      artistName: artists.name,
      genreId: songs.genreId,
      genreName: genres.name,
      fileUrl: songs.fileUrl,
      coverUrl: songs.coverUrl,
      mimeType: songs.mimeType,
      hasVideo: songs.hasVideo,
      durationSec: songs.durationSec,
      playCount: songs.playCount,
      accentColor: songs.accentColor,
    })
    .from(playlistSongs)
    .innerJoin(songs, eq(playlistSongs.songId, songs.id))
    .innerJoin(artists, eq(songs.artistId, artists.id))
    .innerJoin(genres, eq(songs.genreId, genres.id))
    .where(eq(playlistSongs.playlistId, playlistId))
    .orderBy(desc(playlistSongs.addedAt));

  return {
    id: pl.id,
    name: pl.name,
    description: pl.description,
    userId: pl.userId,
    trackCount: trackRows.length,
    coverUrls: trackRows
      .map((t) => t.coverUrl)
      .filter((u): u is string => Boolean(u))
      .slice(0, 4),
    createdAt: pl.createdAt.toISOString(),
    tracks: trackRows,
  };
}
