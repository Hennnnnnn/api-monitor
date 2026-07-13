import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "API Monitor",
  description:
    "Monitoring uptime & API dengan notifikasi Telegram/WhatsApp untuk developer.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="id">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
