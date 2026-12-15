import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";

export type UploadFolder = "audio" | "covers";

export interface SavedFileResult {
  url: string;
  relativePath: string;
  mimeType: string;
  hasVideo: boolean;
  buffer: Buffer;
}

const AUDIO_EXTENSIONS = new Set([".mp3", ".wav", ".ogg", ".m4a", ".mp4", ".webm"]);
const COVER_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp"]);

const MAX_AUDIO_BYTES = 50 * 1024 * 1024; // 50 MB
const MAX_COVER_BYTES = 5 * 1024 * 1024; // 5 MB

const EXT_TO_MIME: Record<string, string> = {
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".ogg": "audio/ogg",
  ".m4a": "audio/mp4",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
};

export function getMimeByExtension(filename: string): string {
  const ext = path.extname(filename).toLowerCase();
  return EXT_TO_MIME[ext] ?? "application/octet-stream";
}

export function isVideoFilename(filename: string): boolean {
  const ext = path.extname(filename).toLowerCase();
  return ext === ".mp4" || ext === ".webm";
}

export function encodeMediaUrl(relativeSegments: string[]): string {
  return "/api/media/" + relativeSegments.map((seg) => encodeURIComponent(seg)).join("/");
}

export interface StorageProvider {
  saveFile(file: File, folder: UploadFolder): Promise<SavedFileResult>;
  deleteFile(urlOrPath: string): Promise<void>;
}

class LocalStorageProvider implements StorageProvider {
  private uploadsRoot = path.resolve(process.cwd(), "public", "uploads");

  async saveFile(file: File, folder: UploadFolder): Promise<SavedFileResult> {
    const ext = path.extname(file.name).toLowerCase();
    const isAudio = folder === "audio";

    if (isAudio && !AUDIO_EXTENSIONS.has(ext)) {
      throw new Error("Format audio/video tidak didukung. Gunakan .mp3, .wav, .ogg, .m4a, .mp4, atau .webm.");
    }
    if (!isAudio && !COVER_EXTENSIONS.has(ext)) {
      throw new Error("Format cover tidak didukung. Gunakan .jpg, .jpeg, .png, atau .webp.");
    }

    const maxBytes = isAudio ? MAX_AUDIO_BYTES : MAX_COVER_BYTES;
    if (file.size <= 0 || file.size > maxBytes) {
      throw new Error(
        isAudio
          ? "Ukuran file audio/MV harus antara 1 byte dan 50 MB."
          : "Ukuran file cover harus antara 1 byte dan 5 MB."
      );
    }

    const targetDir =
      folder === "covers" ? path.join(this.uploadsRoot, "covers") : this.uploadsRoot;
    await fs.mkdir(targetDir, { recursive: true });

    const baseSafe = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9._-]/g, "_")
      .slice(0, 64);
    const uniqueName = `${Date.now()}_${crypto.randomBytes(4).toString("hex")}_${baseSafe || "file"}${ext}`;
    const targetPath = path.join(targetDir, uniqueName);

    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    await fs.writeFile(targetPath, buffer);

    const segments =
      folder === "covers" ? ["uploads", "covers", uniqueName] : ["uploads", uniqueName];

    return {
      url: encodeMediaUrl(segments),
      relativePath: segments.join("/"),
      mimeType: getMimeByExtension(uniqueName),
      hasVideo: isAudio && isVideoFilename(uniqueName),
      buffer,
    };
  }

  async deleteFile(urlOrPath: string | null | undefined): Promise<void> {
    if (!urlOrPath) return;

    let cleanRel = urlOrPath;
    if (cleanRel.startsWith("/api/media/")) {
      cleanRel = cleanRel.slice("/api/media/".length);
    } else if (cleanRel.startsWith("/")) {
      cleanRel = cleanRel.slice(1);
    }

    const decodedSegments = cleanRel
      .split("/")
      .filter(Boolean)
      .map((s) => decodeURIComponent(s));

    const resolved = path.resolve(process.cwd(), "public", ...decodedSegments);
    if (!resolved.startsWith(this.uploadsRoot)) {
      return;
    }

    try {
      await fs.unlink(resolved);
    } catch {
      // Ignore if file already missing on disk
    }
  }
}

export function getStorageProvider(): StorageProvider {
  // Swappable via STORAGE_DRIVER env (local | r2 | blob)
  return new LocalStorageProvider();
}
