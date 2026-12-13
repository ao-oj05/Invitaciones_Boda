import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Laura & Mateo | Nuestra boda",
  description: "Nos encantará celebrar este día contigo.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="es">
      <body>{children}</body>
    </html>
  );
}
