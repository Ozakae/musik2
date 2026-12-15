import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth, type Session } from "@/lib/auth";

export const getServerSession = cache(async (): Promise<Session | null> => {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    return session;
  } catch {
    return null;
  }
});

export async function requireAuth(redirectTo = "/login"): Promise<Session> {
  const session = await getServerSession();
  if (!session) {
    redirect(redirectTo);
  }
  return session;
}

export async function requireAdmin(): Promise<Session> {
  const session = await getServerSession();
  if (!session) {
    redirect("/login?redirect=/admin");
  }
  if (session.user.role !== "admin") {
    redirect("/");
  }
  return session;
}

export async function requireApiAuth(): Promise<
  { session: Session; error: null } | { session: null; error: NextResponse }
> {
  const session = await getServerSession();
  if (!session) {
    return {
      session: null,
      error: NextResponse.json({ error: "Unauthorized" }, { status: 401 }),
    };
  }
  return { session, error: null };
}

export async function requireApiAdmin(): Promise<
  { session: Session; error: null } | { session: null; error: NextResponse }
> {
  const result = await requireApiAuth();
  if (result.error) return result;
  if (result.session.user.role !== "admin") {
    return {
      session: null,
      error: NextResponse.json({ error: "Forbidden: Admin access required" }, { status: 403 }),
    };
  }
  return result;
}
