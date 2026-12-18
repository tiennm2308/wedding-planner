"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

// Static export: client-side redirect (server redirects are not available on GitHub Pages).
export default function Home() {
  const router = useRouter();
  useEffect(() => { router.replace("/dashboard"); }, [router]);
  return <main className="grid min-h-screen place-items-center"><Link href="/dashboard" className="text-primary">Mở Wedding Planner →</Link></main>;
}
