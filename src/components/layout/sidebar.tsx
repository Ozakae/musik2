"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, ListMusic, Search, ShieldCheck, X } from "lucide-react";
import { cn } from "@/lib/format";

interface SidebarProps {
  isAdmin: boolean;
  isLoggedIn: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

export function Sidebar({
  isAdmin,
  isLoggedIn,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const pathname = usePathname();

  const navItems = [
    { href: "/", label: "Discover", icon: Home },
    { href: "/search", label: "Search & Explore", icon: Search },
    {
      href: "/playlists",
      label: "My Playlists",
      icon: ListMusic,
      hint: isLoggedIn ? undefined : "Login",
    },
  ];

  const content = (
    <div className="flex h-full flex-col justify-between p-4">
      <div>
        <div className="flex items-center justify-between px-2 pb-6 pt-1">
          <Link href="/" onClick={onCloseMobile} className="flex items-center gap-3">
            <div className="relative h-9 w-9 overflow-hidden rounded-xl border border-[#FF073A]/40 bg-black p-1 crimson-glow">
              <img
                src="/images/Corael.png"
                alt="Corael Music"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <span className="font-display text-lg font-bold tracking-tight text-white">
                Corael
              </span>
              <span className="ml-1 rounded bg-[#FF073A]/20 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#FF2E5B]">
                2026
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onCloseMobile}
            className="rounded-lg p-1 text-zinc-400 hover:bg-white/10 hover:text-white md:hidden"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onCloseMobile}
                className={cn(
                  "flex items-center justify-between rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  active
                    ? "border border-[#FF073A]/40 bg-[#FF073A]/15 text-white shadow-[0_0_20px_rgba(255,7,58,0.18)]"
                    : "text-zinc-400 hover:bg-white/5 hover:text-zinc-100"
                )}
              >
                <span className="flex items-center gap-3">
                  <Icon
                    className={cn("h-4 w-4", active ? "text-[#FF073A]" : "text-zinc-400")}
                  />
                  {item.label}
                </span>
                {item.hint && (
                  <span className="rounded-full bg-white/5 px-2 py-0.5 text-[10px] text-zinc-500">
                    {item.hint}
                  </span>
                )}
              </Link>
            );
          })}

          {isAdmin && (
            <div className="pt-4">
              <p className="mb-2 px-3 font-mono text-[10px] uppercase tracking-widest text-zinc-500">
                Studio Control
              </p>
              <Link
                href="/admin"
                onClick={onCloseMobile}
                className={cn(
                  "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition",
                  pathname.startsWith("/admin")
                    ? "border border-[#FF073A]/50 bg-[#FF073A]/20 text-white"
                    : "text-zinc-300 hover:bg-white/5 hover:text-white"
                )}
              >
                <ShieldCheck className="h-4 w-4 text-[#FF073A]" />
                Admin Studio
              </Link>
            </div>
          )}
        </nav>
      </div>

      <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5 text-xs text-zinc-400">
        <p className="font-display font-semibold text-zinc-200">
          Dual-Mode Audio & MV
        </p>
        <p className="mt-1 leading-relaxed text-[11px] text-zinc-500">
          Tekan <kbd className="rounded bg-white/10 px-1 py-0.5 font-mono text-zinc-300">Space</kbd>{" "}
          play/pause, <kbd className="rounded bg-white/10 px-1 py-0.5 font-mono text-zinc-300">V</kbd>{" "}
          switch Song ⇄ Video, <kbd className="rounded bg-white/10 px-1 py-0.5 font-mono text-zinc-300">F</kbd>{" "}
          Visualizer.
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Fixed Sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-white/10 bg-[#08080c]/85 backdrop-blur-2xl md:block">
        {content}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm md:hidden"
          onClick={onCloseMobile}
        >
          <aside
            className="h-full w-68 border-r border-white/10 bg-[#09090e]"
            onClick={(e) => e.stopPropagation()}
          >
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
