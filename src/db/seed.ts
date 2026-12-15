import fs from "node:fs/promises";
import path from "node:path";
import { eq } from "drizzle-orm";
import { parseBuffer } from "music-metadata";
import { db, pool } from "./index";
import {
  albums,
  albumSongs,
  artists,
  genres,
  playlists,
  playlistSongs,
  songs,
  user,
} from "./schema";
import { auth } from "@/lib/auth";
import { encodeMediaUrl, getMimeByExtension, isVideoFilename } from "@/lib/storage";

interface SeedTrackSpec {
  title: string;
  artist: string;
  genre: string;
  filename: string;
  coverFilename: string;
  albumTitle: string;
  accentColor: string;
}

const SEED_GENRES = [
  { name: "Vocaloid", slug: "vocaloid" },
  { name: "J-Pop", slug: "j-pop" },
  { name: "Anime OST", slug: "anime-ost" },
  { name: "Electronic", slug: "electronic" },
  { name: "Rock", slug: "rock" },
  { name: "Indie", slug: "indie" },
];

const SEED_TRACKS: SeedTrackSpec[] = [
  {
    title: "IRIS OUT",
    artist: "Kenshi Yonezu",
    genre: "J-Pop",
    filename: "1760540507_IRIS OUT.mp3",
    coverFilename: "1760540507_Iris Out.png",
    albumTitle: "Midnight Anime Sessions",
    accentColor: "255 7 58",
  },
  {
    title: "Machine Love",
    artist: "Jamie Paige feat. Kasane Teto",
    genre: "Vocaloid",
    filename: "1760579526_Machine Love  Teto.mp3",
    coverFilename: "1760579526_TetoMachineLovejpg.jpg",
    albumTitle: "Corael Vocaloid Anthology",
    accentColor: "244 63 94",
  },
  {
    title: "AKARI",
    artist: "Soushi Sakiyama",
    genre: "Anime OST",
    filename:
      "1760667069_Jujutsu Kaisen Season 2 - Ending FULL _AKARI_ by Soushi Sakiyama (Lyrics).mp4",
    coverFilename: "1760667069_Akari.jpeg",
    albumTitle: "Midnight Anime Sessions",
    accentColor: "245 158 11",
  },
  {
    title: "いますぐ輪廻",
    artist: "Hatsune Miku",
    genre: "Vocaloid",
    filename: "1760886485_いますぐ輪廻 初音ミク.mp3",
    coverFilename: "1760886485_Kyu-kurarinjpg.jpg",
    albumTitle: "Corael Vocaloid Anthology",
    accentColor: "6 182 212",
  },
  {
    title: "Kyu-kurarin (Cover)",
    artist: "Iyowa feat. Kafu",
    genre: "Vocaloid",
    filename: "1760971499__Iyowa feat.Kafu）.mp4",
    coverFilename: "1761105456_we.jpeg",
    albumTitle: "Corael Vocaloid Anthology",
    accentColor: "236 72 153",
  },
  {
    title: "PPPP",
    artist: "TAK feat. Hatsune Miku",
    genre: "Electronic",
    filename: "1761657979_PPPP.mp3",
    coverFilename: "1761659793_PPPP.jpg",
    albumTitle: "Corael Vocaloid Anthology",
    accentColor: "168 85 247",
  },
];

async function detectSeedMime(filePath: string): Promise<string> {
  const fallback = getMimeByExtension(filePath);
  try {
    const buf = await fs.readFile(filePath);
    if (buf.length >= 12 && buf.toString("ascii", 4, 8) === "ftyp" && path.extname(filePath).toLowerCase() === ".mp3") {
      return "audio/mp4";
    }
  } catch {
    // ignore
  }
  return fallback;
}

async function extractDurationSeconds(filePath: string, mimeType: string): Promise<number | null> {
  try {
    const buf = await fs.readFile(filePath);
    const meta = await parseBuffer(buf, mimeType, { duration: true });
    if (meta.format.duration && Number.isFinite(meta.format.duration)) {
      return Math.round(meta.format.duration);
    }
  } catch {
    // fallback null
  }
  return null;
}

async function ensureUser(params: {
  email: string;
  password: string;
  name: string;
  username: string;
  role: "admin" | "user";
}) {
  const existing = await db.query.user.findFirst({
    where: eq(user.email, params.email),
  });

  if (!existing) {
    await auth.api.signUpEmail({
      body: {
        email: params.email,
        password: params.password,
        name: params.name,
        username: params.username,
      },
    });
  }

  const target = await db.query.user.findFirst({
    where: eq(user.email, params.email),
  });
  if (target && target.role !== params.role) {
    await db.update(user).set({ role: params.role }).where(eq(user.id, target.id));
  }
  return target!;
}

async function ensureArtist(name: string): Promise<number> {
  const existing = await db.query.artists.findFirst({
    where: eq(artists.name, name),
  });
  if (existing) return existing.id;

  const [res] = await db.insert(artists).values({ name });
  return Number(res.insertId);
}

async function main() {
  console.log("🎵 Seeding Corael Music (corael_music)...");

  // 1. Genres
  const genreMap = new Map<string, number>();
  for (const g of SEED_GENRES) {
    const existing = await db.query.genres.findFirst({
      where: eq(genres.slug, g.slug),
    });
    if (existing) {
      genreMap.set(g.name, existing.id);
    } else {
      const [inserted] = await db.insert(genres).values(g);
      genreMap.set(g.name, Number(inserted.insertId));
    }
  }

  // 2. Demo & Admin Users
  await ensureUser({
    email: "admin@corael.music",
    password: "AdminCorael2026!",
    name: "Corael Admin",
    username: "admin",
    role: "admin",
  });

  const demoUser = await ensureUser({
    email: "demo@corael.music",
    password: "UserCorael2026!",
    name: "Corael Listener",
    username: "listener",
    role: "user",
  });

  // 3. Curated Albums
  const anthArtistId = await ensureArtist("Various Vocaloid Producers");
  const animeArtistId = await ensureArtist("Kenshi Yonezu & Friends");

  const albumDefs = [
    {
      title: "Corael Vocaloid Anthology",
      artistId: anthArtistId,
      coverUrl: encodeMediaUrl(["uploads", "covers", "1760579526_TetoMachineLovejpg.jpg"]),
      releaseYear: 2026,
      accentColor: "244 63 94",
    },
    {
      title: "Midnight Anime Sessions",
      artistId: animeArtistId,
      coverUrl: encodeMediaUrl(["uploads", "covers", "1760540507_Iris Out.png"]),
      releaseYear: 2026,
      accentColor: "255 7 58",
    },
  ];

  const albumMap = new Map<string, number>();
  for (const a of albumDefs) {
    const existing = await db.query.albums.findFirst({
      where: eq(albums.title, a.title),
    });
    if (existing) {
      albumMap.set(a.title, existing.id);
    } else {
      const [inserted] = await db.insert(albums).values(a);
      albumMap.set(a.title, Number(inserted.insertId));
    }
  }

  // 4. Seed Songs from public/uploads/
  const uploadsDir = path.resolve(process.cwd(), "public", "uploads");
  const seededSongIds: number[] = [];

  for (let i = 0; i < SEED_TRACKS.length; i++) {
    const spec = SEED_TRACKS[i];
    const fileUrl = encodeMediaUrl(["uploads", spec.filename]);
    const coverUrl = encodeMediaUrl(["uploads", "covers", spec.coverFilename]);

    const existingSong = await db.query.songs.findFirst({
      where: eq(songs.fileUrl, fileUrl),
    });

    let songId: number;
    if (existingSong) {
      songId = existingSong.id;
    } else {
      const artistId = await ensureArtist(spec.artist);
      const genreId = genreMap.get(spec.genre) ?? Array.from(genreMap.values())[0];
      const diskPath = path.join(uploadsDir, spec.filename);
      const mimeType = await detectSeedMime(diskPath);
      const durationSec = await extractDurationSeconds(diskPath, mimeType);

      const [inserted] = await db.insert(songs).values({
        title: spec.title,
        artistId,
        genreId,
        fileUrl,
        coverUrl,
        mimeType,
        hasVideo: isVideoFilename(spec.filename),
        durationSec,
        playCount: (SEED_TRACKS.length - i) * 18 + 12,
        accentColor: spec.accentColor,
      });
      songId = Number(inserted.insertId);
    }

    seededSongIds.push(songId);

    const targetAlbumId = albumMap.get(spec.albumTitle);
    if (targetAlbumId) {
      await db
        .insert(albumSongs)
        .values({
          albumId: targetAlbumId,
          songId,
          trackOrder: i + 1,
        })
        .onDuplicateKeyUpdate({ set: { trackOrder: i + 1 } });
    }
  }

  // 5. Starter Playlist for Demo User
  if (demoUser) {
    const existingPl = await db.query.playlists.findFirst({
      where: eq(playlists.userId, demoUser.id),
    });
    if (!existingPl) {
      const [plInserted] = await db.insert(playlists).values({
        name: "Late Night Crimson",
        description: "Kurasi lagu & MV pilihan untuk sesi malam di Corael Music.",
        userId: demoUser.id,
      });
      const plId = Number(plInserted.insertId);
      for (const sid of seededSongIds.slice(0, 4)) {
        await db
          .insert(playlistSongs)
          .values({ playlistId: plId, songId: sid })
          .onDuplicateKeyUpdate({ set: { songId: sid } });
      }
    }
  }

  console.log("✅ Seed complete! Admin: admin@corael.music / AdminCorael2026! | User: demo@corael.music / UserCorael2026!");
}

main()
  .catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
