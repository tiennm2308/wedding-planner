import type { Metadata } from "next";
import { PrintPlan } from "@/components/planner/print-plan";

export const metadata: Metadata = { title: "Kế hoạch cưới · bản in" };

export default function PrintPage() {
  return <PrintPlan />;
}
