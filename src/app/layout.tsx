import type { Metadata } from "next";
import { Fraunces, Outfit } from "next/font/google";
import { VersionFooter } from "@/components/shell/version-footer";
import { Toaster } from "@/components/ui/sonner";
import { FieldOpsProvider } from "@/lib/data/store";
import "./globals.css";

const outfit = Outfit({
  subsets: ["latin"],
  variable: "--font-outfit",
});

const fraunces = Fraunces({
  subsets: ["latin"],
  variable: "--font-fraunces",
});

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
    <html lang="en" data-brand="gpps" className={`${outfit.variable} ${fraunces.variable} h-full`}>
      <body className="min-h-full antialiased">
        <FieldOpsProvider>
          {children}
          <VersionFooter />
          <Toaster position="top-center" />
        </FieldOpsProvider>
      </body>
    </html>
  );
}
