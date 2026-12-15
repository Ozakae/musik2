"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { LogOut, Menu, Search, Shield, User } from "lucide-react";
import { authClient } from "@/lib/auth-client";

interface TopbarProps {
  user: {
    id: string;
    name: string;
    email: string;
    role: string;
  } | null;
  onOpenMobileNav: () => void;
  onOpenCommandPalette: () => void;
}

export function Topbar({
  user,
  onOpenMobileNav,
  onOpenCommandPalette,
}: TopbarProps) {
  const router = useRouter();

  const handleLogout = async () => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-white/8 bg-[#060609]/70 px-4 py-3 backdrop-blur-xl sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileNav}
          className="rounded-xl border border-white/10 bg-white/5 p-2 text-zinc-200 hover:bg-white/10 md:hidden"
          aria-label="Open menu"
        >
          <Menu className="h-5 w-5" />
        </button>

        <button
          type="button"
          onClick={onOpenCommandPalette}
          className="flex w-56 items-center justify-between gap-3 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs text-zinc-400 transition hover:border-[#FF073A]/45 hover:bg-white/[0.07] hover:text-zinc-200 sm:w-80"
        >
          <span className="flex items-center gap-2 truncate">
            <Search className="h-3.5 w-3.5 text-[#FF073A]" />
            Cari lagu, artis, MV, album...
          </span>
          <kbd className="hidden rounded bg-white/10 px-1.5 py-0.5 font-mono text-[10px] text-zinc-300 sm:inline">
            Ctrl+K
          </kbd>
        </button>
      </div>

      <div className="flex items-center gap-2.5">
        {user ? (
          <>
            <div className="hidden items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-xs sm:flex">
              {user.role === "admin" ? (
                <Shield className="h-3.5 w-3.5 text-[#FF073A]" />
              ) : (
                <User className="h-3.5 w-3.5 text-zinc-400" />
              )}
              <span className="font-medium text-zinc-100">{user.name}</span>
              {user.role === "admin" && (
                <span className="rounded bg-[#FF073A]/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF2E5B]">
                  ADMIN
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition hover:border-[#FF073A]/50 hover:bg-[#FF073A]/15 hover:text-white"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </>
        ) : (
          <>
            <Link
              href="/login"
              className="rounded-full border border-white/10 bg-white/5 px-4 py-1.5 text-xs font-semibold text-zinc-200 transition hover:border-white/25 hover:bg-white/10"
            >
              Login
            </Link>
            <Link
              href="/register"
              className="rounded-full bg-[#FF073A] px-4 py-1.5 text-xs font-semibold text-white transition hover:bg-[#ff214f] crimson-glow"
            >
              Register
            </Link>
          </>
        )}
      </div>
    </header>
  );
}
