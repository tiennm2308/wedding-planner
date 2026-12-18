import type { Metadata } from "next";

export const metadata: Metadata = { title: "Thiệp điện tử" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
