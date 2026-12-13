export const CAMPUS_CATEGORIES = [
  "Buku & Modul Kuliah",
  "Elektronik & Gadget",
  "Alat Tulis & Perlengkapan Kuliah",
  "Makanan & Minuman",
  "Fashion & Aksesoris",
  "Perlengkapan Kos & Rumah Tangga",
  "Jasa & Lainnya",
] as const;

export function getCategoryAccent(category: string): string {
  switch (category) {
    case "Buku & Modul Kuliah":
      return "from-[#0B2447] to-[#19376D] text-amber-300";
    case "Elektronik & Gadget":
      return "from-slate-800 to-[#13315C] text-sky-200";
    case "Alat Tulis & Perlengkapan Kuliah":
      return "from-amber-100 to-amber-200 text-[#0B2447]";
    case "Makanan & Minuman":
      return "from-amber-50 to-orange-100 text-amber-900";
    case "Fashion & Aksesoris":
      return "from-indigo-900 to-[#0B2447] text-amber-200";
    case "Perlengkapan Kos & Rumah Tangga":
      return "from-slate-200 to-blue-100 text-[#0B2447]";
    default:
      return "from-slate-100 to-slate-200 text-slate-800";
  }
}