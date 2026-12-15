import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { Readable } from "node:stream";
import { NextRequest, NextResponse } from "next/server";
import { getMimeByExtension } from "@/lib/storage";

export const runtime = "nodejs";

const ALLOWED_ROOTS = [
  path.resolve(process.cwd(), "public", "uploads"),
  path.resolve(process.cwd(), "public", "images"),
];

async function detectRealMime(filePath: string, fallbackMime: string): Promise<string> {
  let handle: fsp.FileHandle | null = null;
  try {
    handle = await fsp.open(filePath, "r");
    const buf = Buffer.alloc(12);
    const { bytesRead } = await handle.read(buf, 0, 12, 0);
    if (bytesRead >= 12) {
      const box = buf.toString("ascii", 4, 8);
      const brand = buf.toString("ascii", 8, 12);
      const ext = path.extname(filePath).toLowerCase();

      if (box === "ftyp") {
        if (brand.startsWith("M4A") || brand.startsWith("M4B") || ext === ".mp3") {
          return "audio/mp4";
        }
        return "video/mp4";
      }
      if (buf.toString("ascii", 0, 4) === "RIFF" && brand === "WAVE") {
        return "audio/wav";
      }
      if (buf.toString("ascii", 0, 4) === "OggS") {
        return "audio/ogg";
      }
    }
  } catch {
    // ignore and fallback
  } finally {
    await handle?.close().catch(() => {});
  }
  return fallbackMime;
}

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, HEAD, OPTIONS",
  "Access-Control-Allow-Headers": "Range",
  "Cross-Origin-Resource-Policy": "cross-origin",
};

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ slug: string[] }> }
) {
  const { slug } = await context.params;
  if (!slug || slug.length === 0) {
    return NextResponse.json({ error: "Missing media path" }, { status: 400 });
  }

  const decodedSegments = slug.map((segment) => {
    try {
      return decodeURIComponent(segment);
    } catch {
      return segment;
    }
  });

  const resolvedPath = path.resolve(process.cwd(), "public", ...decodedSegments);
  const isAllowed = ALLOWED_ROOTS.some(
    (root) => resolvedPath === root || resolvedPath.startsWith(root + path.sep)
  );

  if (!isAllowed) {
    return NextResponse.json({ error: "Forbidden path" }, { status: 403 });
  }

  let stat: fs.Stats;
  try {
    stat = await fsp.stat(resolvedPath);
    if (!stat.isFile()) {
      return NextResponse.json({ error: "Not found" }, { status: 404 });
    }
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const fileSize = stat.size;
  const contentType = await detectRealMime(
    resolvedPath,
    getMimeByExtension(resolvedPath)
  );
  const rangeHeader = request.headers.get("range");

  if (rangeHeader) {
    const match = /bytes=(\d*)-(\d*)/.exec(rangeHeader);
    if (!match) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          ...CORS_HEADERS,
          "Content-Range": `bytes */${fileSize}`,
        },
      });
    }

    const start = match[1] ? parseInt(match[1], 10) : 0;
    const end = match[2] ? Math.min(parseInt(match[2], 10), fileSize - 1) : fileSize - 1;

    if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= fileSize) {
      return new NextResponse(null, {
        status: 416,
        headers: {
          ...CORS_HEADERS,
          "Content-Range": `bytes */${fileSize}`,
        },
      });
    }

    const chunkSize = end - start + 1;
    const nodeStream = fs.createReadStream(resolvedPath, { start, end });
    const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

    return new NextResponse(webStream, {
      status: 206,
      headers: {
        ...CORS_HEADERS,
        "Content-Range": `bytes ${start}-${end}/${fileSize}`,
        "Accept-Ranges": "bytes",
        "Content-Length": String(chunkSize),
        "Content-Type": contentType,
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  }

  const nodeStream = fs.createReadStream(resolvedPath);
  const webStream = Readable.toWeb(nodeStream) as ReadableStream<Uint8Array>;

  return new NextResponse(webStream, {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "Accept-Ranges": "bytes",
      "Content-Length": String(fileSize),
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
