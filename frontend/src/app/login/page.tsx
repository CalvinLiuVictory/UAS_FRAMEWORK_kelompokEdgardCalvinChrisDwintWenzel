// "use client";

// import { useState } from "react";
// import { useRouter } from "next/navigation";
// import Link from "next/link";
// import { BrandLogo } from "@/components/BrandLogo";

// export default function LoginPage() {
//   const router = useRouter();
//   const [email, setEmail] = useState("");
//   const [password, setPassword] = useState("");
//   const [error, setError] = useState("");
//   const [loading, setLoading] = useState(false);

//   async function handleSubmit(e: React.FormEvent) {
//     e.preventDefault();
//     setError("");
//     setLoading(true);

//     try {
//       const res = await fetch("/api/v1/auth/login", {
//         method: "POST",
//         headers: { "Content-Type": "application/json" },
//         body: JSON.stringify({ email, password }),
//       });

//       const data = await res.json();
//       if (!res.ok) {
//         setError(data.error || "Email atau kata sandi salah.");
//         return;
//       }

//       if (data.user?.role === "seller") {
//         router.push("/seller");
//       } else if (data.user?.role === "admin") {
//         router.push("/admin");
//       } else {
//         router.push("/");
//       }
//       router.refresh();
//     } catch {
//       setError("Gagal terhubung ke server. Pastikan layanan API aktif.");
//     } finally {
//       setLoading(false);
//     }
//   }

//   return (
//     <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
//       <div className="w-full max-w-md bg-white border border-slate-200 border-t-4 border-t-[#0B2447] rounded-2xl p-6 shadow-sm space-y-5">
//         <div>
//           <BrandLogo size="md" />
//           <h1 className="text-2xl font-bold text-slate-900 mt-3">
//             Masuk ke Beli-o
//           </h1>
//           <p className="text-sm text-slate-500">
//             Marketplace komunitas kampus yang aman dan transparan.
//           </p>
//         </div>

//         {error && (
//           <div
//             role="alert"
//             className="bg-red-50 border border-red-200 text-red-700 text-sm px-3.5 py-2.5 rounded-lg"
//           >
//             {error}
//           </div>
//         )}

//         <form onSubmit={handleSubmit} className="space-y-4">
//           <div>
//             <label
//               htmlFor="email"
//               className="block text-xs font-semibold text-slate-700 mb-1"
//             >
//               Email
//             </label>
//             <input
//               id="email"
//               type="email"
//               required
//               autoComplete="email"
//               placeholder="nama@kampus.ac.id"
//               value={email}
//               onChange={(e) => setEmail(e.target.value)}
//               className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
//             />
//           </div>

//           <div>
//             <label
//               htmlFor="password"
//               className="block text-xs font-semibold text-slate-700 mb-1"
//             >
//               Kata sandi
//             </label>
//             <input
//               id="password"
//               type="password"
//               required
//               autoComplete="current-password"
//               placeholder="••••••••"
//               value={password}
//               onChange={(e) => setPassword(e.target.value)}
//               className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#0B2447]"
//             />
//           </div>

//           <button
//             type="submit"
//             disabled={loading}
//             className="w-full bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-amber-300 font-semibold py-2.5 rounded-lg text-sm transition cursor-pointer"
//           >
//             {loading ? "Memproses..." : "Masuk"}
//           </button>
//         </form>

//         <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
//           <p className="font-semibold text-slate-700">
//             Akun Demo Seed (Password: Password123!):
//           </p>
//           <p>
//             Pembeli: <code className="text-[#0B2447]">pembeli@kampus.ac.id</code>
//           </p>
//           <p>
//             Penjual: <code className="text-[#0B2447]">penjual@kampus.ac.id</code>
//           </p>
//           <p>
//             Admin: <code className="text-[#0B2447]">admin@kampus.ac.id</code>
//           </p>
//         </div>

//         <p className="text-sm text-slate-600 text-center">
//           Belum punya akun?{" "}
//           <Link href="/register" className="text-[#0B2447] font-semibold underline">
//             Daftar
//           </Link>
//         </p>
//       </div>
//     </div>
//   );
// }


"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useI18n } from "@/components/I18nProvider";

export default function LoginPage() {
  const { t } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/v1/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || t("common.errorGeneric"));
        return;
      }
      router.push("/catalog");
      router.refresh();
    } catch {
      setError(t("common.errorGeneric"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-61px)] max-w-md items-center px-4 py-12">
      <div className="w-full rounded-2xl border border-slate-200 bg-white p-8 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-6 flex flex-col items-center text-center">
          <Image
            src="/logo-belio.jpeg"
            alt="Logo Beli-o"
            width={56}
            height={56}
            className="mb-3 rounded-xl object-cover ring-2 ring-amber-400/60"
          />
          <h1 className="text-2xl font-bold text-[#0B2447] dark:text-white">
            {t("auth.loginTitle")}
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {t("auth.loginSubtitle")}
          </p>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-950/60 dark:text-red-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t("auth.emailLabel")}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder={t("auth.emailPlaceholder")}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t("auth.passwordLabel")}
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t("auth.passwordPlaceholder")}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[#0B2447] focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:border-amber-400"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#0B2447] py-2.5 text-sm font-bold text-amber-400 transition hover:bg-[#103160] disabled:opacity-60 dark:bg-amber-400 dark:text-[#0B2447] dark:hover:bg-amber-300"
          >
            {loading ? t("common.loading") : t("nav.login")}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600 dark:text-slate-400">
          {t("auth.noAccount")}{" "}
          <Link href="/register" className="font-bold text-[#0B2447] underline dark:text-amber-400">
            {t("nav.register")}
          </Link>
        </p>
      </div>
    </div>
  );
}