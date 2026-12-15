"use client";

import Link from "next/link";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Lock, Mail, User } from "lucide-react";
import { authClient } from "@/lib/auth-client";

export default function RegisterPage() {
  const router = useRouter();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    const trimmedName = name.trim();
    const { error: authError } = await authClient.signUp.email({
      name: trimmedName,
      email: email.trim(),
      password,
    });

    if (authError) {
      setError(authError.message || "Gagal mendaftar. Coba gunakan email lain.");
      setLoading(false);
      return;
    }

    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12 ambient-backdrop">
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
              Daftar Akun Corael
            </h1>
            <p className="text-xs text-zinc-400">
              Simpan lagu & MV favorit ke playlist pribadimu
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
              Nama Tampilan
            </label>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 focus-within:border-[#FF073A]">
              <User className="h-4 w-4 text-zinc-500" />
              <input
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Nama kamu"
                className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>
          </div>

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
                placeholder="nama@email.com"
                className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-medium text-zinc-300">
              Password (min. 6 karakter)
            </label>
            <div className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-black/50 px-3.5 py-2.5 focus-within:border-[#FF073A]">
              <Lock className="h-4 w-4 text-zinc-500" />
              <input
                type="password"
                required
                minLength={6}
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
            {loading ? "Mendaftarkan..." : "Daftar"}
          </button>
        </form>

        <p className="mt-5 text-center text-xs text-zinc-400">
          Sudah punya akun?{" "}
          <Link href="/login" className="font-semibold text-[#FF2E5B] hover:underline">
            Login di sini
          </Link>
        </p>
      </div>
    </div>
  );
}
