import type { Metadata } from "next";
import { Noto_Sans, Noto_Sans_Telugu, Noto_Sans_Devanagari, Noto_Nastaliq_Urdu } from "next/font/google";
import "./globals.css";
import { SettingsProvider } from "@/lib/settings";
import { AppShell } from "@/components/AppShell";
import { RegisterSW } from "@/components/RegisterSW";

const notoSans = Noto_Sans({ variable: "--font-noto-sans", subsets: ["latin"], display: "swap" });
const notoTelugu = Noto_Sans_Telugu({ variable: "--font-noto-telugu", subsets: ["telugu"], display: "swap" });
const notoDevanagari = Noto_Sans_Devanagari({ variable: "--font-noto-devanagari", subsets: ["devanagari"], display: "swap" });
const notoUrdu = Noto_Nastaliq_Urdu({ variable: "--font-noto-urdu", subsets: ["arabic"], display: "swap" });

export const metadata: Metadata = {
  title: "Back2Books — Telangana SSC Class 10 learning",
  description:
    "Free AI-powered Telangana SSC Class 10 preparation. Eight complete courses, foundation school, 60-day plan, multilingual teaching (English/Telugu/Hindi/Urdu), source-grounded AI tutor, camera upload, previous-paper analysis, revision and exam practice.",
  applicationName: "Back2Books",
  keywords: ["Back2Books", "Telangana SSC", "Class 10", "SSC", "Telugu", "board exam", "foundation", "60-day plan", "AI tutor"],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" className={`${notoSans.variable} ${notoTelugu.variable} ${notoDevanagari.variable} ${notoUrdu.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:p-2 focus:bg-white">Skip to main content</a>
        <SettingsProvider>
          <AppShell>{children}</AppShell>
          <RegisterSW />
        </SettingsProvider>
      </body>
    </html>
  );
}
