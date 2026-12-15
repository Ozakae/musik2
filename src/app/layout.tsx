import type { Metadata } from "next";
import { Space_Grotesk, Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  subsets: ["latin"],
  variable: "--font-space-grotesk",
  display: "swap",
});

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-plus-jakarta",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Corael Music — Crimson Noir Audio & MV Studio",
  description:
    "Platform streaming musik & MV berstandar 2026 dengan pemutar tanpa jeda, mode Song ⇄ Video, visualizer 60fps, dan atmosfer Crimson Noir.",
  icons: {
    icon: "/images/Corael.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${spaceGrotesk.variable} ${plusJakarta.variable} ${jetbrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#060609] text-zinc-100 antialiased selection:bg-[#FF073A]/35 selection:text-white">
        {children}
      </body>
    </html>
  );
}
