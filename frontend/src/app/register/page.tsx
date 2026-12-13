"use client";

import { useState } from "react";
import Link from "next/link";

export default function RegisterPage() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"buyer" | "seller">("buyer");
  const [agreePrivacy, setAgreePrivacy] = useState(false);

  const [step, setStep] = useState<"form" | "check-email">("form");
  const [verifyToken, setVerifyToken] = useState("");
  const [verifyMsg, setVerifyMsg] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setError("");

    const normalizedEmail = email.trim().toLowerCase();
    if (role === "seller" && !normalizedEmail.endsWith("@kampus.ac.id")) {
      setError(
        "Pendaftaran penjual khusus menggunakan email kampus (@kampus.ac.id). Gunakan email @kampus.ac.id atau daftar sebagai Pembeli."
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          email: normalizedEmail,
          password,
          role,
          agree_privacy: agreePrivacy,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Pendaftaran gagal.");
        return;
      }

      setVerifyToken(data.verify_token || "");
      setStep("check-email");
    } catch {
      setError("Gagal terhubung ke server. Pastikan layanan API aktif.");
    } finally {
      setLoading(false);
    }
  }

  async function handleVerifyNow() {
    if (!verifyToken) return;
    setVerifying(true);

    try {
      const res = await fetch(
        `/api/v1/auth/verify?token=${encodeURIComponent(verifyToken)}`
      );
      const data = await res.json();

      if (res.ok) {
        setVerifyMsg(
          data.community
            ? `Email terverifikasi! Anda otomatis bergabung ke ${data.community.name}.`
            : "Email terverifikasi! Silakan masuk."
        );
      } else {
        setVerifyMsg(data.error || "Verifikasi gagal.");
      }
    } catch {
      setVerifyMsg("Gagal menghubungi server untuk verifikasi.");
    } finally {
      setVerifying(false);
    }
  }

  if (step === "check-email") {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-6 shadow-sm text-center space-y-4">
          <h1 className="text-xl font-bold text-slate-900">Cek email Anda</h1>
          <p className="text-sm text-slate-600">
            Kami mengirim tautan verifikasi ke <strong>{email}</strong>. Klik
            tautan untuk mengaktifkan akun Anda.
          </p>

          {verifyToken && !verifyMsg && (
            <button
              type="button"
              disabled={verifying}
              onClick={handleVerifyNow}
              className="w-full bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-amber-300 font-semibold py-2.5 rounded-lg text-sm transition cursor-pointer"
            >
              {verifying
                ? "Memverifikasi..."
                : "Simulasikan Klik Tautan Verifikasi"}
            </button>
          )}

          {verifyMsg && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm p-3 rounded-lg">
              {verifyMsg}
            </div>
          )}

          <div className="text-sm pt-2">
            <Link href="/login" className="text-[#0B2447] font-semibold underline">
              Ke halaman Masuk
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 border-t-4 border-t-[#0B2447] rounded-2xl p-6 shadow-sm space-y-4">
        <div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 font-extrabold text-[#0B2447] text-lg tracking-tight"
          >
            <span>Beli-O</span>
            <span className="text-[10px] bg-amber-100 text-[#0B2447] px-1.5 py-0.5 rounded font-bold">
              FT UKWMS
            </span>
          </Link>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">
            Buat akun Beli-O
          </h1>
          <p className="text-sm text-slate-500">
            Gabung ke marketplace komunitas kampus Anda.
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

        <form onSubmit={handleRegister} className="space-y-3.5">
          <div>
            <span className="block text-xs font-semibold text-slate-700 mb-1.5">
              Daftar sebagai
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => {
                  setRole("buyer");
                  setError("");
                }}
                className={`py-2 px-3 rounded-lg border text-sm font-semibold transition cursor-pointer ${
                  role === "buyer"
                    ? "border-[#0B2447] bg-[#0B2447] text-amber-300"
                    : "border-slate-300 text-slate-600 hover:bg-slate-50"
                }`}
              >
                Pembeli
              </button>
              <button
                type="button"
                onClick={() => {
                  setRole("seller");
                  setError("");
                }}
                className={`py-2 px-3 rounded-lg border text-sm font-semibold transition cursor-pointer ${
                  role === "seller"
                    ? "border-[#0B2447] bg-[#0B2447] text-amber-300"
                    : "border-slate-300 text-slate-600 hover:bg-slate-50"
                }`}
              >
                Penjual
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="name"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Nama lengkap
            </label>
            <input
              id="name"
              type="text"
              required
              minLength={2}
              placeholder="Contoh: Budi Santoso"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label
                htmlFor="reg-email"
                className="block text-xs font-semibold text-slate-700"
              >
                Email
              </label>
              <span
                className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${
                  role === "seller"
                    ? "bg-amber-100 text-[#0B2447]"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {role === "seller"
                  ? "Wajib @kampus.ac.id"
                  : "@kampus.ac.id / Gmail / Umum"}
              </span>
            </div>
            <input
              id="reg-email"
              type="email"
              required
              placeholder={
                role === "seller"
                  ? "nama@kampus.ac.id"
                  : "nama@kampus.ac.id atau nama@gmail.com"
              }
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
            />
            {role === "seller" ? (
              <p className="text-xs text-[#0B2447] font-medium mt-1">
                Akun <strong>Penjual</strong> khusus menggunakan email domain{" "}
                <strong>@kampus.ac.id</strong> untuk menjaga keamanan komunitas.
              </p>
            ) : (
              <p className="text-xs text-slate-500 mt-1">
                Pembeli boleh menggunakan <strong>@kampus.ac.id</strong> maupun
                email umum seperti <strong>@gmail.com</strong>.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-password"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Kata sandi
            </label>
            <input
              id="reg-password"
              type="password"
              required
              minLength={8}
              placeholder="Minimal 8 karakter"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-600 pt-1 cursor-pointer">
            <input
              type="checkbox"
              required
              checked={agreePrivacy}
              onChange={(e) => setAgreePrivacy(e.target.checked)}
              className="mt-0.5"
            />
            <span>
              Saya menyetujui kebijakan privasi (rekomendasi personal otomatis
              mati secara default).
            </span>
          </label>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-amber-300 font-semibold py-2.5 rounded-lg text-sm transition cursor-pointer"
          >
            {loading ? "Mendaftarkan..." : "Buat akun"}
          </button>
        </form>

        <p className="text-sm text-slate-600 text-center">
          Sudah punya akun?{" "}
          <Link href="/login" className="text-[#0B2447] font-semibold underline">
            Masuk
          </Link>
        </p>
      </div>
    </div>
  );
}