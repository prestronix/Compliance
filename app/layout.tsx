// app/layout.tsx
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Compliance Intelligence | Healthcare Member Engagement",
  description:
    "Real-time regulatory compliance alerts for Medicare, Medicaid, and Commercial health plan member engagement professionals. Powered by Federal Register + Gemini AI.",
  keywords: [
    "healthcare compliance",
    "CMS",
    "HHS",
    "Medicare",
    "Medicaid",
    "member engagement",
    "star ratings",
    "SDoH",
    "health risk assessments",
  ],
  openGraph: {
    title: "Compliance Intelligence Dashboard",
    description:
      "AI-powered regulatory alerts for healthcare member engagement professionals.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.variable} font-sans`}>{children}</body>
    </html>
  );
}
