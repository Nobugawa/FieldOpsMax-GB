"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookOpen, CalendarDays, ClipboardList, House, Map, Receipt, Settings, Smartphone, Users } from "lucide-react";
import { AccountMenu, AccountNavBlock } from "@/components/shell/account-menu";
import { useBrandLogos } from "@/components/shell/use-brand-logos";
import { useSession } from "@/lib/supabase/auth";
import { cn } from "cn";
import { BrandMark } from "@/components/brand-mark";
import { useFieldOps } from "@/lib/data/store";
import { useTerms } from "@/lib/terminology-context";
import { brandOf } from "@/lib/data/selectors";
import { useEffect } from "react";

const NAV = [
  { href: "/", label: "Home", icon: House, mobile: false, term: null },
  { href: "/schedule", label: "Today", icon: CalendarDays, mobile: true, term: null },
  { href: "/jobs", label: "Jobs", icon: ClipboardList, mobile: true, term: "job" as const },
  { href: "/customers", label: "Customers", icon: Users, mobile: true, term: "customer" as const },
  { href: "/invoices", label: "Money", icon: Receipt, mobile: true, term: "money" as const },
  { href: "/canvass", label: "Canvass", icon: Map, mobile: true, term: null },
  { href: "/reference", label: "Reference", icon: BookOpen, mobile: true, term: null },
  { href: "/tech", label: "Field", icon: Smartphone, mobile: true, term: null },
  { href: "/settings", label: "Settings", icon: Settings, mobile: true, term: null },
];

function active(pathname: string, href: string) {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { db, displayBrandId, activeBrandId, setActiveBrandId, error, clearError } = useFieldOps();
  const { t } = useTerms();
  const { demo, email, exitDemo } = useSession();
  const logos = useBrandLogos();
  const items = NAV.map((item) => ({
    ...item,
    label: item.term === "money" ? t("money") : item.term ? t(item.term, "plural") : item.label,
  }));
  const brand = db ? brandOf(db, displayBrandId) : null;

  useEffect(() => {
    if (!brand) return;
    document.documentElement.dataset.brand = brand.code;
  }, [brand]);

  return (
    <div className="min-h-screen bg-background text-foreground">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-50 focus:rounded-lg focus:bg-card focus:px-3 focus:py-2"
      >
        Skip to content
      </a>
      <header className="sticky top-0 z-30 border-b border-border bg-background/90 backdrop-blur">
        <div className="flex items-center gap-3 px-4 py-3 md:px-6">
          <Link href="/" className="min-w-0 rounded-xl focus-visible:ring-3 focus-visible:ring-ring/50">
            {brand ? <BrandMark brand={brand} logoUrl={logos[brand.code]} /> : <span className="text-sm">Field Ops Max</span>}
          </Link>
          <div className="ml-auto flex items-center gap-2">
          <div className="flex rounded-full bg-muted p-1" role="group" aria-label="Brand">
            {db?.brands.map((item) => {
              const selected = item.id === activeBrandId;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setActiveBrandId(item.id)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-medium transition-colors",
                    selected ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground",
                  )}
                >
                  {item.shortName}
                </button>
              );
            })}
          </div>
          <AccountMenu />
          </div>
        </div>
        {demo && !email ? (
          <p role="status" className="flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-border bg-[#f3e6c8] px-4 py-2 text-sm">
            Demo data — sign in to see your list.
            <button type="button" className="font-medium underline" onClick={exitDemo}>Exit demo</button>
          </p>
        ) : null}
      </header>
      <div className="md:grid md:grid-cols-[13.5rem_minmax(0,1fr)]">
        <nav aria-label="Office" className="hidden border-r border-border px-3 py-4 md:block">
          <p className="px-2 pb-2 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Field Ops Max
          </p>
          <ul className="space-y-1">
            {items.map((item) => {
              const Icon = item.icon;
              const on = active(pathname, item.href);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={on ? "page" : undefined}
                    className={cn(
                      "flex items-center gap-2 rounded-xl px-2.5 py-2 text-sm",
                      on ? "bg-primary text-primary-foreground" : "text-foreground hover:bg-muted",
                    )}
                  >
                    <Icon className="size-4" aria-hidden />
                    {item.label}
                  </Link>
                </li>
              );
            })}
          </ul>
          <AccountNavBlock />
        </nav>
        <main id="main" className="mx-auto w-full max-w-[840px] px-4 pt-4 pb-28 md:px-8 md:pt-6 md:pb-16">
          {error ? (
            <div role="alert" className="mb-4 flex items-start justify-between gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm">
              <p>{error}</p>
              <button type="button" className="font-medium underline" onClick={clearError}>
                Dismiss
              </button>
            </div>
          ) : null}
          {children}
        </main>
      </div>
      <nav
        aria-label="Office"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 pr-16 backdrop-blur md:hidden"
      >
        <ul className="flex overflow-x-auto">
          {items.filter((item) => item.mobile).map((item) => {
            const Icon = item.icon;
            const on = active(pathname, item.href);
            return (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={on ? "page" : undefined}
                  className={cn(
                    "flex h-16 min-w-[4.2rem] flex-1 flex-col items-center justify-center gap-1 px-1 text-[10px]",
                    on ? "text-primary" : "text-muted-foreground",
                  )}
                >
                  <Icon className="size-5" aria-hidden />
                  {item.label}
                </Link>
              </li>
            );
          })}
          <li>
            <AccountMenu compact side="top" />
          </li>
        </ul>
      </nav>
    </div>
  );
}
