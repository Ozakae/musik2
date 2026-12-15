import {
  boolean,
  int,
  mysqlTable,
  primaryKey,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/mysql-core";
import { relations } from "drizzle-orm";

/* ============================================================================
   Better Auth Tables (MySQL)
   ============================================================================ */

export const user = mysqlTable("user", {
  id: varchar("id", { length: 36 }).primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  username: varchar("username", { length: 100 }).unique(),
  email: varchar("email", { length: 255 }).notNull().unique(),
  emailVerified: boolean("email_verified").default(false).notNull(),
  image: text("image"),
  role: varchar("role", { length: 32 }).default("user").notNull(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const session = mysqlTable("session", {
  id: varchar("id", { length: 36 }).primaryKey(),
  expiresAt: timestamp("expires_at").notNull(),
  token: varchar("token", { length: 255 }).notNull().unique(),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
  ipAddress: varchar("ip_address", { length: 64 }),
  userAgent: text("user_agent"),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = mysqlTable("account", {
  id: varchar("id", { length: 36 }).primaryKey(),
  accountId: varchar("account_id", { length: 255 }).notNull(),
  providerId: varchar("provider_id", { length: 255 }).notNull(),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: timestamp("access_token_expires_at"),
  refreshTokenExpiresAt: timestamp("refresh_token_expires_at"),
  scope: text("scope"),
  password: text("password"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const verification = mysqlTable("verification", {
  id: varchar("id", { length: 36 }).primaryKey(),
  identifier: varchar("identifier", { length: 255 }).notNull(),
  value: text("value").notNull(),
  expiresAt: timestamp("expires_at").notNull(),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow(),
});

/* ============================================================================
   Corael Music Domain Tables
   ============================================================================ */

export const artists = mysqlTable("artists", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull().unique(),
  imageUrl: varchar("image_url", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const genres = mysqlTable("genres", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 80 }).notNull().unique(),
  slug: varchar("slug", { length: 80 }).notNull().unique(),
});

export const albums = mysqlTable("albums", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  artistId: int("artist_id")
    .notNull()
    .references(() => artists.id, { onDelete: "cascade" }),
  coverUrl: varchar("cover_url", { length: 500 }),
  releaseYear: int("release_year"),
  accentColor: varchar("accent_color", { length: 32 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const songs = mysqlTable("songs", {
  id: int("id").autoincrement().primaryKey(),
  title: varchar("title", { length: 200 }).notNull(),
  artistId: int("artist_id")
    .notNull()
    .references(() => artists.id, { onDelete: "cascade" }),
  genreId: int("genre_id")
    .notNull()
    .references(() => genres.id),
  fileUrl: varchar("file_url", { length: 500 }).notNull(),
  coverUrl: varchar("cover_url", { length: 500 }),
  mimeType: varchar("mime_type", { length: 64 }).default("audio/mpeg").notNull(),
  hasVideo: boolean("has_video").default(false).notNull(),
  durationSec: int("duration_sec"),
  playCount: int("play_count").default(0).notNull(),
  accentColor: varchar("accent_color", { length: 32 }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const albumSongs = mysqlTable(
  "album_songs",
  {
    albumId: int("album_id")
      .notNull()
      .references(() => albums.id, { onDelete: "cascade" }),
    songId: int("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    trackOrder: int("track_order").default(0).notNull(),
  },
  (table) => [primaryKey({ columns: [table.albumId, table.songId] })]
);

export const playlists = mysqlTable("playlists", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 160 }).notNull(),
  description: text("description"),
  userId: varchar("user_id", { length: 36 })
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().onUpdateNow().notNull(),
});

export const playlistSongs = mysqlTable(
  "playlist_songs",
  {
    playlistId: int("playlist_id")
      .notNull()
      .references(() => playlists.id, { onDelete: "cascade" }),
    songId: int("song_id")
      .notNull()
      .references(() => songs.id, { onDelete: "cascade" }),
    addedAt: timestamp("added_at").defaultNow().notNull(),
  },
  (table) => [primaryKey({ columns: [table.playlistId, table.songId] })]
);

/* ============================================================================
   Relations
   ============================================================================ */

export const userRelations = relations(user, ({ many }) => ({
  playlists: many(playlists),
}));

export const artistRelations = relations(artists, ({ many }) => ({
  songs: many(songs),
  albums: many(albums),
}));

export const genreRelations = relations(genres, ({ many }) => ({
  songs: many(songs),
}));

export const albumRelations = relations(albums, ({ one, many }) => ({
  artist: one(artists, {
    fields: [albums.artistId],
    references: [artists.id],
  }),
  albumSongs: many(albumSongs),
}));

export const songRelations = relations(songs, ({ one, many }) => ({
  artist: one(artists, {
    fields: [songs.artistId],
    references: [artists.id],
  }),
  genre: one(genres, {
    fields: [songs.genreId],
    references: [genres.id],
  }),
  albumSongs: many(albumSongs),
  playlistSongs: many(playlistSongs),
}));

export const albumSongRelations = relations(albumSongs, ({ one }) => ({
  album: one(albums, {
    fields: [albumSongs.albumId],
    references: [albums.id],
  }),
  song: one(songs, {
    fields: [albumSongs.songId],
    references: [songs.id],
  }),
}));

export const playlistRelations = relations(playlists, ({ one, many }) => ({
  user: one(user, {
    fields: [playlists.userId],
    references: [user.id],
  }),
  playlistSongs: many(playlistSongs),
}));

export const playlistSongRelations = relations(playlistSongs, ({ one }) => ({
  playlist: one(playlists, {
    fields: [playlistSongs.playlistId],
    references: [playlists.id],
  }),
  song: one(songs, {
    fields: [playlistSongs.songId],
    references: [songs.id],
  }),
}));

export type UserRow = typeof user.$inferSelect;
export type ArtistRow = typeof artists.$inferSelect;
export type GenreRow = typeof genres.$inferSelect;
export type AlbumRow = typeof albums.$inferSelect;
export type SongRow = typeof songs.$inferSelect;
export type PlaylistRow = typeof playlists.$inferSelect;
