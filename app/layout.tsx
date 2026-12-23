import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";

export const metadata: Metadata = {
  metadataBase: process.env.VERCEL_PROJECT_PRODUCTION_URL ? new URL(`https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`) : undefined,
  title: "Katha & Kahini | Mahabharata and Ramayana short films",
  description: "Watch the Mahabharata and Ramayana as illustrated short films, told in Hindi.",
  openGraph: { images: ["/assets/share.jpg"], type: "website" },
  icons: { icon: "/assets/logo.svg" },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en" data-theme="dark"><body><Providers>{children}</Providers></body></html>;
}

