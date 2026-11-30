import { cn } from "cn";
import type { Brand } from "@/lib/data/types";

export function BrandMark({
  brand,
  size = "md",
  className,
}: {
  brand: Pick<Brand, "code" | "shortName" | "legalName">;
  size?: "sm" | "md";
  className?: string;
}) {
  const facilities = brand.code === "gpfm";
  return (
    <span className={cn("flex min-w-0 items-center gap-2.5", className)}>
      <span
        aria-hidden
        className={cn(
          "grid shrink-0 place-items-center rounded-xl font-semibold text-primary-foreground",
          facilities ? "bg-[var(--brand-strong)]" : "bg-primary",
          size === "sm" ? "size-8 text-[10px]" : "size-10 text-xs",
        )}
      >
        {facilities ? "FM" : "GP"}
      </span>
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
