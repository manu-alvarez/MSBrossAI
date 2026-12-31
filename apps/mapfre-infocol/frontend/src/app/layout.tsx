import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "InfoCool - Automatización de Partes MAPFRE",
  description:
    "Peritación manual local; las operaciones reales de InfoCol requieren autorización existente.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
