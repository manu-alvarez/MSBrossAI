import type { Metadata, Viewport } from "next";
import "./globals.css";
import "../styles/magic-effects.css";
import MagicBackground from "@/components/MagicBackground";

const base=process.env.NEXT_PUBLIC_BASE_PATH||"/app/cuentos-magicos";
export const metadata: Metadata = {
  metadataBase: new URL((base==="/cuentos-magicos"?"https://manuelalvarez.dev":"https://msbross.me")+base),
  title: "Cuentos Mágicos — MSBrossAI",
  description: "Generador de Cuentos Infantiles Personalizados",
  manifest: base+(process.env.NEXT_PUBLIC_CUENTOS_PUBLIC_BYOK==="1"?"/manifest-public.json":"/manifest.json"),
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: "Cuentos Mágicos — MSBrossAI",
  },
  formatDetection: {
    telephone: false,
  },
  icons: {
    icon: [
      { url: base+(process.env.NEXT_PUBLIC_CUENTOS_PUBLIC_BYOK==="1"?"/icon-192.png":"/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
      { url: base+(process.env.NEXT_PUBLIC_CUENTOS_PUBLIC_BYOK==="1"?"/icon-512.png":"/icons/icon-512.png"), sizes: "512x512", type: "image/png" },
    ],
    apple: [
      { url: base+(process.env.NEXT_PUBLIC_CUENTOS_PUBLIC_BYOK==="1"?"/icon-192.png":"/icons/icon-192.png"), sizes: "192x192", type: "image/png" },
    ],
  },
};

export const viewport: Viewport = {
  themeColor: "#f59e0b",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es">
      <head>
        <link rel="manifest" href={base+(process.env.NEXT_PUBLIC_CUENTOS_PUBLIC_BYOK==="1"?"/manifest-public.json":"/manifest.json")} />
        <meta name="apple-mobile-web-app-capable" content="yes" />
        <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
        <link rel="apple-touch-icon" href={base+(process.env.NEXT_PUBLIC_CUENTOS_PUBLIC_BYOK==="1"?"/icon-192.png":"/icons/icon-192.png")} />
      </head>
      <body className="antialiased relative bg-gradient-to-br from-amber-950 via-stone-950 to-orange-950 min-h-screen text-white">
        <MagicBackground />
        <div className="relative z-10">{children}</div>
      </body>
    </html>
  );
}
