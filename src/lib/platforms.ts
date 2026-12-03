import type { SupabaseClient } from "@supabase/supabase-js";
import { logDiagnostic } from "@/lib/diagnostics";

export const BUILTIN_PLATFORMS = [
  "ServiceChannel",
  "Corrigo",
  "FMX",
  "Verisae",
  "MaintainX",
  "UpKeep",
  "Fiix",
  "Limble",
  "eMaint",
  "None / Direct",
  "Unknown",
];

export async function loadPlatforms(client: SupabaseClient): Promise<string[]> {
  const { data, error } = await client.from("wo_platforms").select("name, sort_order").is("deleted_at", null).order("sort_order");
  if (error) {
    logDiagnostic("wo_platforms is missing", `${error.message} Apply docs/migrations/v108_library_and_platforms.sql.`);
    return BUILTIN_PLATFORMS;
  }
  const names = (data ?? []).map((row) => String(row.name)).filter(Boolean);
  return names.length ? names : BUILTIN_PLATFORMS;
}

export async function addPlatform(client: SupabaseClient, tenantId: string, name: string): Promise<void> {
  const { error } = await client.from("wo_platforms").insert({ tenant_id: tenantId, name, is_builtin: false, sort_order: 50 });
  if (error) {
    logDiagnostic("Could not save the new platform", error.message);
    throw new Error(error.message);
  }
}
