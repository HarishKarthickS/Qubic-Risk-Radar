import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Qubic Risk Radar | Self-hosted incident monitoring",
  description: "Review Qubic rule matches, linked blockchain evidence, and incident status in a self-hosted workspace.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
