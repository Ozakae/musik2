import { NextRequest, NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { genres } from "@/db/schema";
import { requireApiAdmin } from "@/lib/auth-guard";
import { getAllGenres } from "@/lib/queries";
import { slugify } from "@/lib/format";

const createGenreSchema = z.object({
  name: z.string().trim().min(1, "Nama genre wajib diisi").max(80),
});

export async function GET() {
  const list = await getAllGenres();
  return NextResponse.json({ genres: list });
}

export async function POST(request: NextRequest) {
  const { error } = await requireApiAdmin();
  if (error) return error;

  const json = await request.json().catch(() => null);
  const parsed = createGenreSchema.safeParse(json);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Nama genre tidak valid" },
      { status: 400 }
    );
  }

  const slug = slugify(parsed.data.name);
  const existing = await db.query.genres.findFirst({
    where: eq(genres.slug, slug),
  });
  if (existing) {
    return NextResponse.json({ genre: existing });
  }

  const [inserted] = await db
    .insert(genres)
    .values({ name: parsed.data.name, slug });

  return NextResponse.json(
    { genre: { id: Number(inserted.insertId), name: parsed.data.name, slug } },
    { status: 201 }
  );
}
