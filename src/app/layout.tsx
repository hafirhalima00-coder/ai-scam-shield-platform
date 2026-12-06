import type { Metadata, Viewport } from "next";
import { Inter, JetBrains_Mono, Noto_Sans_Arabic } from "next/font/google";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { LanguageProvider } from "@/lib/i18n/provider";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext"],
  display: "swap",
});

const jetbrains = JetBrains_Mono({
  variable: "--font-jetbrains",
  subsets: ["latin"],
  display: "swap",
});

const notoArabic = Noto_Sans_Arabic({
  variable: "--font-noto-arabic",
  subsets: ["arabic"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  applicationName: "AI Scam Shield",
  title: {
    default: "AI Scam Shield — Detect. Explain. Prevent.",
    template: "%s · AI Scam Shield",
  },
  description:
    "Evidence-first scam analysis for phishing, smishing, fake websites, job scams, investment fraud and impersonation. Transparent 0–100 risk scoring in English, French and Arabic.",
  keywords: [
    "scam detection",
    "phishing",
    "smishing",
    "fraud prevention",
    "cybersecurity",
    "AI Scam Shield",
  ],
  authors: [{ name: "AI Scam Shield" }],
  openGraph: {
    title: "AI Scam Shield — Think Before You Click",
    description:
      "Paste a suspicious message. Get a transparent risk score, the evidence behind it, and the next safe action.",
    type: "website",
    siteName: "AI Scam Shield",
  },
  twitter: {
    card: "summary_large_image",
    title: "AI Scam Shield",
    description: "Detect. Explain. Prevent. A safer digital tomorrow.",
  },
  icons: {
    icon: "/favicon.ico",
  },
};

export const viewport: Viewport = {
  themeColor: "#04070d",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      dir="ltr"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrains.variable} ${notoArabic.variable} h-full`}
    >
      <body className="page-ambient flex min-h-full flex-col bg-void text-ink antialiased">
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-cyan focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-void"
        >
          Skip to content
        </a>
        <LanguageProvider>
          <SiteHeader />
          <main id="main" className="flex-1">
            {children}
          </main>
          <SiteFooter />
        </LanguageProvider>
      </body>
    </html>
  );
}
