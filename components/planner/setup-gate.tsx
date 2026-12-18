"use client";
import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { usePlanner, useHydrated } from "@/lib/planner/store";

/** Without a plan, every page sends the couple to /plan (the one-page brief), except Settings. */
export function SetupGate({ children }: { children: React.ReactNode }) {
  const data = usePlanner();
  const hydrated = useHydrated();
  const path = usePathname().replace(/\/$/, "");
  const router = useRouter();
  const redirect = hydrated && !data.profile && path !== "/settings" && path !== "/plan";
  useEffect(() => { if (redirect) router.replace("/plan"); }, [redirect, router]);
  if (!hydrated || redirect) return <div className="h-64 animate-pulse rounded-2xl bg-white/60" />;
  return <>{children}</>;
}
