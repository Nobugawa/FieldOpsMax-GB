"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/shell/page-header";
import { loadMembership } from "@/lib/canvass-repo";
import { loadLiveBrands, uploadBrandLogo } from "@/lib/customers-repo";
import { getSupabase } from "@/lib/supabase/client";
import { useSession } from "@/lib/supabase/auth";

type BrandCard = { id: string; code: string; name: string; logoPath: string; preview: string };

export function BrandingScreen() {
  const { session, demo } = useSession();
  const [brands, setBrands] = useState<BrandCard[]>([]);
  const [role, setRole] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");

  useEffect(() => {
    if (!session || demo) return;
    const client = getSupabase();
    loadMembership(client).then((row) => setRole(row?.role ?? "")).catch(() => setRole(""));
    loadLiveBrands(client)
      .then((rows) => setBrands(rows.map((row) => ({ ...row, preview: "" }))))
      .catch((reason) => setNotice(reason instanceof Error ? reason.message : "Could not load brands"));
  }, [demo, session]);

  const canUpload = role === "owner" || role === "admin";

  return (
    <div>
      <PageHeader
        eyebrow="Settings"
        title="Branding"
        description="Upload a logo for GPPS and for GPFM. The header uses it in place of the letter mark. A new file replaces the previous one."
      />
      {!session || demo ? (
        <p className="max-w-[720px] rounded-2xl bg-[#f3e6c8] px-3 py-2 text-sm">Sign in as an owner or admin to save a logo. Demo mode keeps the letter mark.</p>
      ) : null}
      {session && !demo && role && !canUpload ? (
        <p className="max-w-[720px] text-sm">Only an owner or admin can upload logos. You are signed in as {role}.</p>
      ) : null}
      {notice ? <p role="alert" className="mt-3 max-w-[720px] text-sm text-destructive">{notice}</p> : null}
      <ul className="mt-4 grid max-w-[720px] gap-3">
        {(brands.length ? brands : [
          { id: "gpps", code: "gpps", name: "GPPS", logoPath: "", preview: "" },
          { id: "gpfm", code: "gpfm", name: "GPFM", logoPath: "", preview: "" },
        ]).map((brand) => (
          <li key={brand.code} className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-semibold">{brand.name}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{brand.logoPath ? `Saved at ${brand.logoPath}` : "No logo yet. The header shows GP or FM."}</p>
            {brand.preview ? <img src={brand.preview} alt="" className="mt-3 h-16 w-16 rounded-xl bg-white object-contain" /> : null}
            <label className="mt-3 block text-sm font-medium" htmlFor={`logo-${brand.code}`}>Logo file</label>
            <input
              id={`logo-${brand.code}`}
              className="mt-1 block w-full text-sm"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              disabled={!canUpload || busy === brand.code}
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                setBusy(brand.code);
                setNotice("");
                try {
                  const client = getSupabase();
                  const member = await loadMembership(client);
                  if (!member) throw new Error("No staff membership for this email.");
                  const url = await uploadBrandLogo(client, member, brand.id, file);
                  setBrands((current) => current.map((item) => item.code === brand.code ? { ...item, preview: url, logoPath: `${member.tenantId}/brands/${brand.id}/logo` } : item));
                  toast.success(`${brand.name} logo saved`);
                } catch (reason) {
                  const message = reason instanceof Error ? reason.message : "Upload failed";
                  setNotice(message);
                } finally {
                  setBusy("");
                }
              }}
            />
            {busy === brand.code ? <p className="mt-2 text-sm">Uploading…</p> : null}
          </li>
        ))}
      </ul>
    </div>
  );
}
