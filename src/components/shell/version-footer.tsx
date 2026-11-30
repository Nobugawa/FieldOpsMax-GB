import { APP_VERSION } from "@/lib/version";

export function VersionFooter() {
  return (
    <footer className="pointer-events-none fixed right-3 bottom-2 z-50 md:bottom-3">
      <p className="rounded-full bg-background/90 px-2 py-1 text-[11px] font-medium tracking-wide text-muted-foreground shadow-sm ring-1 ring-border">
        {APP_VERSION}
      </p>
    </footer>
  );
}
