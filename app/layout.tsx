import type { Metadata, Viewport } from "next";
import { Be_Vietnam_Pro, Cormorant_Garamond } from "next/font/google";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Wedding Planner", template: "%s · Wedding Planner" },
  description: "Kế hoạch cưới Việt – Nhật: timeline, ngân sách, khách mời, nhà cung cấp và ngày cưới.",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { themeColor: "#faf6f0", width: "device-width", initialScale: 1 };

const body = Be_Vietnam_Pro({ subsets: ["latin", "vietnamese"], weight: ["400", "500", "600", "700"], variable: "--font-body", display: "swap" });
const display = Cormorant_Garamond({ subsets: ["latin", "vietnamese"], weight: ["500", "600", "700"], variable: "--font-display", display: "swap" });

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="vi">
      <body className={`${body.variable} ${display.variable} font-[family-name:var(--font-body)] antialiased bg-background text-foreground`}>
        {children}
      </body>
    </html>
  );
}
