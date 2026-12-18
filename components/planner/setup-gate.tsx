"use client";
import { usePathname } from "next/navigation";
import { usePlanner, useHydrated } from "@/lib/planner/store";
import { SetupWizard } from "./setup-wizard";
import { OpenFromDrive } from "./sync-ui";

export function SetupGate({ children }: { children: React.ReactNode }) {
  const data = usePlanner();
  const hydrated = useHydrated();
  const path = usePathname();
  if (!hydrated) return <div className="h-64 animate-pulse rounded-2xl bg-white/60" />;
  if (!data.profile && path !== "/settings") return <><OpenFromDrive /><SetupWizard /></>;
  return <>{children}</>;
}
