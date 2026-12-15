export type PlaybackMode = "song" | "video";
export type LoopMode = "off" | "playlist" | "single";
export type VisualizerStyle = "bars" | "wave";

export interface Track {
  id: number;
  title: string;
  artistId: number;
  artistName: string;
  genreId: number;
  genreName: string;
  fileUrl: string;
  coverUrl: string | null;
  mimeType: string;
  hasVideo: boolean;
  durationSec: number | null;
  playCount: number;
  accentColor: string | null;
  albumTitles?: string[];
  albumIds?: number[];
}

export interface AlbumSummary {
  id: number;
  title: string;
  artistId: number;
  artistName: string;
  coverUrl: string | null;
  releaseYear: number | null;
  accentColor: string | null;
  trackCount: number;
}

export interface AlbumDetail extends AlbumSummary {
  tracks: Track[];
}

export interface PlaylistSummary {
  id: number;
  name: string;
  description: string | null;
  userId: string;
  trackCount: number;
  coverUrls: string[];
  createdAt: string;
}

export interface PlaylistDetail extends PlaylistSummary {
  tracks: Track[];
}

export interface GenreItem {
  id: number;
  name: string;
  slug: string;
}
