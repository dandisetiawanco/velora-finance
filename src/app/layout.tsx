import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { MotionConfig } from "motion/react";
import { VeloraProvider } from "@/features/VeloraContext";
import { AppShell } from "@/components/navigation/AppShell";
import "@/styles/tokens.css";
import "@/styles/velora.css";

const inter = Inter({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  title: "VELORA | Financial Intelligence",
  description:
    "Your money, in focus. Make every rupiah count. Personal and studio financial management engineered by NGOPREK DIGITAL.",
  icons: {
    icon: [
      { url: "/branding/velora-app-icon.svg", type: "image/svg+xml" },
      { url: "/branding/velora-app-icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/branding/velora-app-icon-512.png",
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem("velora-theme")||"light";var r=t==="system"?(window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"):t;document.documentElement.setAttribute("data-velora-theme",r);var m=document.querySelector('meta[name="color-scheme"]');if(m){m.setAttribute("content",t==="system"?"light dark":t);}}catch(e){}})();`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={inter.variable} suppressHydrationWarning>
      <head>
        <meta name="color-scheme" content="light dark" />
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <MotionConfig reducedMotion="user">
          <VeloraProvider>
            <AppShell>{children}</AppShell>
          </VeloraProvider>
        </MotionConfig>
      </body>
    </html>
  );
}
