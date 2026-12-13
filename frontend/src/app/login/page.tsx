"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Email atau kata sandi salah.");
        return;
      }

      if (data.user?.role === "seller") {
        router.push("/seller");
      } else if (data.user?.role === "admin") {
        router.push("/admin");
      } else {
        router.push("/");
      }
      router.refresh();
    } catch {
      setError("Gagal terhubung ke server. Pastikan backend Go sedang berjalan.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
        <div>
          <Link
            href="/"
            className="inline-block font-extrabold text-[#0B2447] text-lg tracking-tight"
          >
            Beli-O
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Masuk ke Beli-O
          </h1>
          <p className="text-sm text-slate-500">
            Marketplace komunitas kampus yang aman dan transparan.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5 rounded-lg"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label
              htmlFor="email"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              placeholder="nama@kampus.ac.id"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
            />
          </div>

          <div>
            <label
              htmlFor="password"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Kata sandi
            </label>
            <input
              id="password"
              type="password"
              required
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-white font-semibold py-2.5 rounded-lg text-sm transition cursor-pointer"
          >
            {loading ? "Memproses..." : "Masuk"}
          </button>
        </form>

        <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
          <p className="font-semibold text-slate-700">
            Akun Demo Seed (Password: Password123!):
          </p>
          <p>
            Pembeli: <code className="text-[#0B2447]">pembeli@kampus.ac.id</code>
          </p>
          <p>
            Penjual: <code className="text-[#0B2447]">penjual@kampus.ac.id</code>
          </p>
          <p>
            Admin: <code className="text-[#0B2447]">admin@kampus.ac.id</code>
          </p>
        </div>

        <p className="text-sm text-slate-600 text-center">
          Belum punya akun?{" "}
          <Link href="/register" className="text-[#0B2447] font-semibold underline">
            Daftar
          </Link>
        </p>
      </div>
    </div>
  );
}