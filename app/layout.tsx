import type { Metadata, Viewport } from "next";
import { Cormorant_SC, Geist } from "next/font/google";
import { Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { SpeedInsights } from "@vercel/speed-insights/next"
import { Analytics } from "@vercel/analytics/next"
import { SiteShell } from "@/components/SiteShell";
import { CartProvider } from "@/context/CartContext";

const hindSiliguri = Hind_Siliguri({
  weight: ["400", "500", "600", "700"],
  subsets: ["bengali"],
  variable: "--font-hind-siliguri",
  display: "swap",
});

const cormorantSC = Cormorant_SC({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const geist = Geist({
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700"],
  variable: "--font-geist",
  display: "swap",
});

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export const metadata: Metadata = {
  title: "Nusrat Collection",
  description:
    "Nusrat is designed for your wardrobe with timeless clothes.",
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
      { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    ],
    apple: [
      { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
    ],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${cormorantSC.variable} ${geist.variable} ${hindSiliguri.variable}`}>
      <body className="bg-white text-[#121212] font-sans antialiased selection:bg-[#121212] selection:text-white">
        <CartProvider>
          <SiteShell>{children}</SiteShell>
        </CartProvider>
        <SpeedInsights />
        <Analytics />
      </body>
    </html>
  );
}
