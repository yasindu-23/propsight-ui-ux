import type { Metadata, Viewport } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";

// Brand fonts from the Propsights booklet: Lora (serif voice for headings) + Inter (everything else).
const heading = Lora({ subsets: ["latin"], variable: "--font-heading", display: "swap" });
const body = Inter({ subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: { default: "Propsights: AI property assistant for busy owners", template: "%s · Propsights" },
  description:
    "Propsights records your property expenses, researches your market and reminds you of what matters. An AI property assistant for busy owners.",
};

export const viewport: Viewport = { themeColor: "#ffffff" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${heading.variable} ${body.variable}`}>
      <body className="min-h-dvh">{children}</body>
    </html>
  );
}
