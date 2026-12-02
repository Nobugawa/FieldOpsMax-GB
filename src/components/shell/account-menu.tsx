"use client";

import { LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSession } from "@/lib/supabase/auth";

export function AccountMenu({ side = "bottom", compact = false }: { side?: "bottom" | "top"; compact?: boolean }) {
  const { email, demo, signOut, exitDemo } = useSession();
  const label = email || (demo ? "Demo mode" : "Account");

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        className={compact
          ? "flex h-16 min-w-[4.2rem] flex-col items-center justify-center gap-1 px-1 text-[10px] text-muted-foreground"
          : "inline-flex h-10 items-center gap-2 rounded-full border border-border bg-card px-2 text-sm md:px-3"}
        aria-label={email ? `Account menu for ${email}` : "Account menu"}
      >
        <UserRound className={compact ? "size-5" : "size-4"} aria-hidden />
        {compact ? "More" : <span className="hidden max-w-[9rem] truncate md:inline">{label}</span>}
      </DropdownMenuTrigger>
      <DropdownMenuContent side={side} align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="max-w-64 truncate">{label}</DropdownMenuLabel>
          {email ? (
            <DropdownMenuItem onClick={() => signOut().catch(() => undefined)}>
              <LogOut aria-hidden />
              Sign out
            </DropdownMenuItem>
          ) : (
            <DropdownMenuItem onClick={exitDemo}>
              <LogOut aria-hidden />
              Exit demo
            </DropdownMenuItem>
          )}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export function AccountNavBlock() {
  const { email, demo, signOut, exitDemo } = useSession();
  return (
    <div className="mt-4 rounded-xl border border-border px-2.5 py-2">
      <p className="truncate text-xs text-muted-foreground">{email || (demo ? "Demo mode" : "Not signed in")}</p>
      {email ? (
        <Button variant="outline" className="mt-2 h-9 w-full" onClick={() => signOut().catch(() => undefined)}>
          Sign out
        </Button>
      ) : (
        <Button variant="outline" className="mt-2 h-9 w-full" onClick={exitDemo}>
          Exit demo
        </Button>
      )}
    </div>
  );
}
