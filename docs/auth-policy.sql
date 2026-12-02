-- Not applied. Tenant sign-in policy for a later Supabase Auth migration.
-- Password, email OTP, magic link, phone OTP, Google OAuth, and TOTP MFA
-- map to Supabase Auth. Roles that require MFA are enforced at AAL2
-- with row-level security (for example office writes require aal = 'aal2').

alter table tenant_settings
  add column if not exists auth_policy jsonb not null default '{}'::jsonb;

-- Example shape. Missing keys fall back to the defaults in src/lib/auth-policy.ts.
-- {
--   "emailPassword": true,
--   "magicLink": true,
--   "emailOtp": true,
--   "phoneOtp": false,
--   "google": true,
--   "mfa": {
--     "owner": "required",
--     "admin": "required",
--     "office": "required",
--     "tech": "optional"
--   }
-- }
-- phoneOtp stays false until an SMS provider is approved.
-- Texts are about 1 cent each through Twilio and are not sent by this prototype.

comment on column tenant_settings.auth_policy is
  'Per-tenant login methods and authenticator policy. Phone OTP is off until SMS provider approval.';
