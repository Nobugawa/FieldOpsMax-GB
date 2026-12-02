import type { Metadata } from "next";
import { VersionFooter } from "@/components/shell/version-footer";
import { Toaster } from "@/components/ui/sonner";
import { FieldOpsProvider } from "@/lib/data/store";
import { AuthPolicyProvider } from "@/lib/auth-policy-context";
import { CanvassProvider } from "@/lib/canvass/store";
import { AuthGate } from "@/components/auth/auth-gate";
import { SupabaseAuthProvider } from "@/lib/supabase/auth";
import { TerminologyProvider } from "@/lib/terminology-context";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Field Ops Max",
    template: "%s · Field Ops Max",
  },
  description:
    "Office and field prototype for Great Precision Property Services and Great Precision Facilities Management.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-brand="gpps" className="h-full">
      <body className="min-h-full antialiased" style={{ fontFamily: "Arial, Helvetica, sans-serif" }}>
        <TerminologyProvider>
          <AuthPolicyProvider>
          <SupabaseAuthProvider>
          <CanvassProvider>
          <FieldOpsProvider>
            <AuthGate>{children}</AuthGate>
            <VersionFooter />
            <Toaster position="top-center" />
          </FieldOpsProvider>
          </CanvassProvider>
          </SupabaseAuthProvider>
          </AuthPolicyProvider>
        </TerminologyProvider>
      </body>
    </html>
  );
}
