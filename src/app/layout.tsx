import type { Metadata } from "next";
import { Montserrat, Merriweather, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const montserrat = Montserrat({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-sans",
  display: "swap",
});

const merriweather = Merriweather({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Uno Minda | Enterprise APQP & Stage-Gate Platform",
    template: "%s | Uno Minda APQP",
  },
  description:
    "Uno Minda Kyoraku Ltd / SCS — Enterprise APQP, Design Micro Plan (DMP), Quality Checksheets & 4-Gate Control System",
  icons: {
    icon: "/images/uno-minda-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${montserrat.variable} ${merriweather.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-screen bg-white font-sans text-[#1E293B] antialiased selection:bg-[#0095D9]/15 selection:text-[#0077B3]">
        {children}
      </body>
    </html>
  );
}