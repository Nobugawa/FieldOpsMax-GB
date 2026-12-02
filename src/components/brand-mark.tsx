import { cn } from "cn";
import type { Brand } from "@/lib/data/types";

export function BrandMark({
  brand,
  size = "md",
  className,
  logoUrl,
}: {
  brand: Pick<Brand, "code" | "shortName" | "legalName">;
  size?: "sm" | "md";
  className?: string;
  logoUrl?: string | null;
}) {
  const facilities = brand.code === "gpfm";
  const box = size === "sm" ? "size-8" : "size-10";
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      {logoUrl ? (
        <img src={logoUrl} alt="" className={cn("shrink-0 rounded-xl bg-white object-contain", box)} />
      ) : (
      <span
        aria-hidden
        className={cn(
          "grid shrink-0 place-items-center rounded-xl font-semibold text-primary-foreground",
          facilities ? "bg-[var(--brand-strong)]" : "bg-primary",
          box,
          size === "sm" ? "text-[10px]" : "text-xs",
        )}
      >
        {facilities ? "FM" : "GP"}
      </span>
      )}
      <span className="min-w-0 text-left">
        <span className="block font-serif text-base leading-none font-semibold tracking-tight text-foreground">
          {brand.shortName}
        </span>
        <span className="mt-1 block truncate text-[11px] leading-tight text-muted-foreground">
          {brand.legalName}
        </span>
      </span>
    </span>
  );
}
