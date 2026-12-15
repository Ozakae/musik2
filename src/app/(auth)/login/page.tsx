"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Lock, Mail } from "lucide-react";
import { authClient } from "@/lib/auth-client";

function LoginFormInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTarget = searchParams.get("redirect") || "/";

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const { error: authError } = await authClient.signIn.email({
      email: email.trim(),
      password,
    });

    if (authError) {
      setError(authError.message || "Email atau password salah.");
      setLoading(false);
      return;
    }

    router.push(redirectTarget);
    router.refresh();
  };

  return (
    <div className="w-full max-w-md rounded-3xl p-7 sm:p-8 glass-panel">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Kembali ke Katalog
      </Link>

      <div className="mt-5 flex items-center gap-3">
        <img
          src="/images/Corael.png"
          alt="Corael"
          className="h-10 w-10 rounded-xl border border-[#FF073A]/40 bg-black p-1"
        />
        <div>
          <h1 className="font-display text-2xl font-bold text-white">
            Masuk ke Corael
          </h1>
          <p className="text-xs text-zinc-400">
            Kelola playlist pribadimu atau masuk ke Admin Studio
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-[#FF073A]/50 bg-[#FF073A]/15 px-3.5 py-2.5 text-xs text-white">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">
            Email
          </label>
          <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 focus-within:border-[#FF073A]">
            <Mail className="h-4 w-4 text-zinc-500" />
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@corael.music"
              className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="mb-1.5 block text-xs font-medium text-zinc-300">
            Password
          </label>
          <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 focus-within:border-[#FF073A]">
            <Lock className="h-4 w-4 text-zinc-500" />
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full rounded-full bg-[#FF073A] py-2.5 text-sm font-semibold text-white transition hover:bg-[#ff214f] disabled:opacity-50 crimson-glow"
        >
          {loading ? "Memproses..." : "Login"}
        </button>
      </form>

      <div className="mt-5 rounded-2xl border border-white/8 bg-white/[0.03] p-3.5 text-[11px] text-zinc-400">
        <p className="font-semibold text-zinc-200">Akun Demo Lokal:</p>
        <p className="mt-1 font-mono">
          User: demo@corael.music / UserCorael2026!
        </p>
        <p className="font-mono">Admin: admin@corael.music / AdminCorael2026!</p>
      </div>

      <p className="mt-5 text-center text-xs text-zinc-400">
        Belum punya akun?{" "}
        <Link href="/register" className="font-semibold text-[#FF2E5B] hover:underline">
          Daftar di sini
        </Link>
      </p>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 ambient-backdrop">
      <Suspense fallback={<div className="text-sm text-zinc-400">Memuat...</div>}>
        <LoginFormInner />
      </Suspense>
    </div>
  );
}
