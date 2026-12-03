import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "THE TIME SET — Historical Television Simulator",
  description:
    "Grounded Fiction. Honestly Labeled. Experience television from any day in history using only real, sourced facts.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      {/* Browser extensions (e.g., Bitwarden) inject bis_ attributes — not an app bug. */}
      <body className="antialiased" suppressHydrationWarning>{children}</body>
    </html>
  );
}
