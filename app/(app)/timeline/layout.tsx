import type { Metadata } from "next";

export const metadata: Metadata = { title: "Master Timeline" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
