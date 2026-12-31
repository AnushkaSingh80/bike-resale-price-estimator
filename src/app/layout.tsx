import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Used Bike Price Estimator",
  description:
    "Explainable rule-based price estimator for used Indian two-wheelers.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
