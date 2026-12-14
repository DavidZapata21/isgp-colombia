import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Manrope } from "next/font/google";
import { siteInfo } from "@/config/site";
import "./globals.css";

const bricolageGrotesque = Bricolage_Grotesque({
  variable: "--font-display",
  subsets: ["latin"],
  weight: ["600", "700"],
});

const manrope = Manrope({
  variable: "--font-body",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
});

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#1459e8" },
    { media: "(prefers-color-scheme: dark)", color: "#0c1822" },
  ],
  width: "device-width",
  initialScale: 1.0,
  maximumScale: 5.0,
  userScalable: true,
};

export const metadata: Metadata = {
  title: {
    template: `%s | ${siteInfo.title}`,
    default: siteInfo.title,
  },
  description: siteInfo.description,
  metadataBase: new URL(siteInfo.url),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <body className={`${bricolageGrotesque.variable} ${manrope.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
