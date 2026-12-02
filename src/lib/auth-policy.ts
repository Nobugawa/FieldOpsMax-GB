export type MfaPolicy = "required" | "optional" | "off";

export type AuthRole = "owner" | "admin" | "office" | "tech";

export type AuthPolicy = {
  emailPassword: boolean;
  magicLink: boolean;
  emailOtp: boolean;
  /** Stays off until an SMS provider is approved. The control is disabled. */
  phoneOtp: boolean;
  google: boolean;
  mfa: Record<AuthRole, MfaPolicy>;
};

export const AUTH_POLICY_STORAGE_KEY = "fom.authPolicy";

export const DEFAULT_AUTH_POLICY: AuthPolicy = {
  emailPassword: true,
  magicLink: true,
  emailOtp: true,
  phoneOtp: false,
  google: true,
  mfa: {
    owner: "required",
    admin: "required",
    office: "required",
    tech: "optional",
  },
};

export const AUTH_ROLES: { id: AuthRole; label: string }[] = [
  { id: "owner", label: "Owner" },
  { id: "admin", label: "Admin" },
  { id: "office", label: "Office" },
  { id: "tech", label: "Tech" },
];

export function mergeAuthPolicy(value: unknown): AuthPolicy {
  const next = structuredClone(DEFAULT_AUTH_POLICY);
  if (!value || typeof value !== "object") return next;
  const record = value as Partial<AuthPolicy>;
  if (typeof record.emailPassword === "boolean") next.emailPassword = record.emailPassword;
  if (typeof record.magicLink === "boolean") next.magicLink = record.magicLink;
  if (typeof record.emailOtp === "boolean") next.emailOtp = record.emailOtp;
  next.phoneOtp = false;
  if (typeof record.google === "boolean") next.google = record.google;
  for (const role of AUTH_ROLES) {
    const policy = record.mfa?.[role.id];
    if (policy === "required" || policy === "optional" || policy === "off") next.mfa[role.id] = policy;
  }
  return next;
}
