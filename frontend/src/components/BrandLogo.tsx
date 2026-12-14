"use client";

interface BrandLogoProps {
  size?: "sm" | "md" | "lg";
  variant?: "light" | "auto";
}

export function BrandLogo({ size = "md", variant = "auto" }: BrandLogoProps) {
  const imgSize =
    size === "sm" ? "h-8 w-8" : size === "lg" ? "h-12 w-12" : "h-9 w-9";
  const textSize =
    size === "sm" ? "text-base" : size === "lg" ? "text-2xl" : "text-lg";

  const textColor =
    variant === "light"
      ? "text-amber-400"
      : "text-[#0B2447] dark:text-amber-400";

  return (
    <span className="inline-flex items-center gap-2.5">
      <img
        src="/logo-belio.jpeg"
        alt="Beli-o Logo"
        className={`${imgSize} rounded-lg object-cover ring-1 ring-amber-400/50`}
      />
      <span className={`${textSize} font-extrabold tracking-tight ${textColor}`}>
        Beli-o
      </span>
    </span>
  );
}

export default BrandLogo;