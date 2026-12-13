import Link from "next/link";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  showTag?: boolean;
  darkBg?: boolean;
}

export function BrandLogo({
  href = "/",
  size = "md",
  showTag = true,
  darkBg = false,
}: BrandLogoProps) {
  const imgSize =
    size === "sm" ? "h-7 w-7" : size === "lg" ? "h-11 w-11" : "h-9 w-9";
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group">
      <span className="inline-flex items-center justify-center bg-white rounded-lg p-1 shadow-xs border border-slate-200/80 shrink-0">
        <img
          src="/logo-belio.jpeg"
          alt="Logo Beli-o"
          className={`${imgSize} object-contain rounded-sm`}
        />
      </span>
      <span className="inline-flex items-center gap-1.5">
        <span
          className={`font-extrabold tracking-tight ${textSize} ${
            darkBg ? "text-white" : "text-[#0B2447]"
          }`}
        >
          Beli-o
        </span>
        {showTag && (
          <span
            className={`text-[10px] px-1.5 py-0.5 rounded font-bold ${
              darkBg
                ? "bg-amber-400/20 text-amber-300 border border-amber-400/30"
                : "bg-amber-100 text-[#0B2447]"
            }`}
          >
            FT UKWMS
          </span>
        )}
      </span>
    </Link>
  );
}