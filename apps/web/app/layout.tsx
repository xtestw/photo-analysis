import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "Photo Analysis | 摄影参数分析",
  description: "上传照片反推拍摄参数，获取场景化设备建议",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" className="dark">
      <body className={`${geistSans.variable} ${geistMono.variable} min-h-screen font-sans`}>
        <div className="pointer-events-none fixed inset-0 bg-grid opacity-40" aria-hidden />
        <div className="pointer-events-none fixed -left-32 top-0 h-96 w-96 rounded-full bg-amber-500/10 blur-3xl" aria-hidden />
        <div className="pointer-events-none fixed -right-32 bottom-0 h-96 w-96 rounded-full bg-orange-600/5 blur-3xl" aria-hidden />
        <div className="relative">{children}</div>
      </body>
    </html>
  );
}
