"use client";
import { PlanBuilder } from "@/components/planner/plan-builder";
import { OpenFromDrive } from "@/components/planner/sync-ui";
import { usePlanner } from "@/lib/planner/store";

export default function PlanPage() {
  const data = usePlanner();
  return <>{!data.profile && <OpenFromDrive />}<PlanBuilder /></>;
}
