"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Navbar from "@/components/Navbar";

type UserInfo = {
  id: string;
  name: string;
  email: string;
  role: string;
  email_verified: boolean;
  created_at: string;
};

type UserPreference = {
  personalization_enabled: boolean;
  promo_notifications: "off" | "weekly" | "every_promo";
};

export default function ProfilePrivacyPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserInfo | null>(null);
  const [pref, setPref] = useState<UserPreference>({
    personalization_enabled: false,
    promo_notifications: "off",
  });
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState("");
  const [err, setErr] = useState("");

  useEffect(() => {
    fetch("/api/v1/profile", { cache: "no-store" })
      .then((r) => {
        if (r.status === 401) {
          router.push("/login");
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then((d) => {
        if (!d) return;
        setUser(d.user);
        if (d.preference) {
          setPref({
            personalization_enabled: Boolean(d.preference.personalization_enabled),
            promo_notifications: d.preference.promo_notifications || "off",
          });
        }
      })
      .finally(() => setLoading(false));
  }, [router]);

  async function handleSavePreferences(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    setErr("");
    setSaving(true);
    try {
      const res = await fetch("/api/v1/profile/preferences", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(pref),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Gagal menyimpan preferensi.");
        return;
      }
      setMsg("Pengaturan privasi dan notifikasi berhasil disimpan.");
    } finally {
      setSaving(false);
    }
  }

  async function handleDeleteAccount() {
    const confirmed = window.confirm(
      "Yakin ingin menonaktifkan akun Beli-o Anda? Akun tidak dapat digunakan kembali dan riwayat ulasan Anda akan dianonimkan."
    );
    if (!confirmed) return;

    setDeleting(true);
    try {
      const res = await fetch("/api/v1/profile", { method: "DELETE" });
      if (res.ok) {
        router.push("/login");
        router.refresh();
      } else {
        const d = await res.json();
        setErr(d.error || "Gagal menonaktifkan akun.");
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <Navbar />
      <main className="max-w-3xl w-full mx-auto px-4 py-8 space-y-6 flex-1">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Profil & Kontrol Privasi</h1>
          <p className="text-sm text-slate-500">
            Beli-o menerapkan prinsip Privacy-by-Default: pelacakan personalisasi nonaktif secara bawaan.
          </p>
        </div>

        {msg && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-sm px-4 py-3 rounded-xl">
            {msg}
          </div>
        )}
        {err && (
          <div className="bg-red-50 border border-red-200 text-red-700 text-sm px-4 py-3 rounded-xl">
            {err}
          </div>
        )}

        {loading || !user ? (
          <div className="bg-white border border-slate-200 rounded-xl p-8 animate-pulse h-48" />
        ) : (
          <>
            {/* Informasi Akun */}
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-bold text-slate-900">Informasi Akun</h2>
              <div className="grid sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">Nama Lengkap</span>
                  <strong className="text-slate-900">{user.name}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Email Kampus</span>
                  <strong className="text-slate-900">{user.email}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Peran Akun</span>
                  <strong className="uppercase text-[#0B2447]">{user.role}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">Status Email</span>
                  <strong className="text-emerald-700">
                    {user.email_verified ? "Terverifikasi" : "Belum Verifikasi"}
                  </strong>
                </div>
              </div>
            </section>

            {/* Pengaturan Privacy-by-Default */}
            <form
              onSubmit={handleSavePreferences}
              className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-bold text-slate-900">Preferensi Privasi & Notifikasi</h2>

              <label className="flex items-start gap-3 p-3.5 rounded-lg border border-slate-200 cursor-pointer hover:bg-slate-50">
                <input
                  type="checkbox"
                  checked={pref.personalization_enabled}
                  onChange={(e) =>
                    setPref((p) => ({ ...p, personalization_enabled: e.target.checked }))
                  }
                  className="mt-1"
                />
                <div className="space-y-0.5">
                  <span className="text-sm font-semibold text-slate-900 block">
                    Aktifkan Rekomendasi Personalisasi
                  </span>
                  <span className="text-xs text-slate-500 block">
                    Secara default nonaktif. Jika diaktifkan, katalog dapat menyesuaikan urutan produk berdasarkan riwayat pencarian Anda.
                  </span>
                </div>
              </label>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Frekuensi Notifikasi Promo Kampus
                </label>
                <select
                  value={pref.promo_notifications}
                  onChange={(e) =>
                    setPref((p) => ({
                      ...p,
                      promo_notifications: e.target.value as UserPreference["promo_notifications"],
                    }))
                  }
                  className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 bg-white"
                >
                  <option value="off">Mati (Default â€” Tanpa Notifikasi Promo)</option>
                  <option value="weekly">Ringkasan Mingguan</option>
                  <option value="every_promo">Setiap Ada Promo Baru</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={saving}
                className="bg-[#0B2447] hover:bg-[#13315C] disabled:opacity-50 text-white font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer"
              >
                {saving ? "Menyimpan..." : "Simpan Preferensi Privasi"}
              </button>
            </form>

            {/* Zona Penonaktifan Akun */}
            <section className="bg-white border border-red-200 rounded-xl p-6 space-y-3">
              <h2 className="font-bold text-red-700">Nonaktifkan & Hapus Akun</h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                Sesuai hak perlindungan data pengguna, menonaktifkan akun akan mencabut akses login secara permanen dan mengubah identitas penulis pada seluruh ulasan Anda menjadi <strong>Pengguna Terhapus</strong>.
              </p>
              <button
                type="button"
                disabled={deleting}
                onClick={handleDeleteAccount}
                className="border border-red-300 bg-red-50 hover:bg-red-100 text-red-700 font-semibold px-4 py-2 rounded-lg text-xs cursor-pointer"
              >
                {deleting ? "Memproses..." : "Nonaktifkan Akun Saya"}
              </button>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
