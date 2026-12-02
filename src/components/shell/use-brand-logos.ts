"use client";

import { useEffect, useState } from "react";
import { loadBrandLogos } from "@/lib/customers-repo";
import { useSession } from "@/lib/supabase/auth";

export function useBrandLogos(): Record<string, string> {
  const { client, session, demo } = useSession();
  const [logos, setLogos] = useState<Record<string, string>>({});
  useEffect(() => {
    if (!session || demo) {
      setLogos({});
      return;
    }
    let cancel = false;
    loadBrandLogos(client)
      .then((next) => { if (!cancel) setLogos(next); })
      .catch(() => { if (!cancel) setLogos({}); });
    return () => { cancel = true; };
  }, [client, demo, session]);
  return logos;
}
