import type { Metadata } from "next";
import { DM_Serif_Display, Geist } from "next/font/google";
import "./globals.css";
import { Providers } from "@/components/providers/providers";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});
const displayFont = DM_Serif_Display({
  variable: "--font-display-family",
  weight: "400",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Immobilier.cm — Biens immobiliers à Yaoundé et Douala",
  description:
    "Plateforme immobilière au Cameroun : maisons, appartements, terrains et locaux commerciaux à louer ou à vendre à Yaoundé et Douala.",
  keywords: [
    "Immobilier Cameroun",
    "Louer Yaoundé",
    "Louer Douala",
    "Acheter maison Cameroun",
    "Bonapriso",
    "Bastos",
  ],
  authors: [{ name: "Immobilier.cm" }],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="fr" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${displayFont.variable} antialiased bg-background text-foreground`}
      >
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}