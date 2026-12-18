import { MobileNav, Sidebar } from "@/components/planner/nav";
import { SetupGate } from "@/components/planner/setup-gate";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex min-h-screen bg-[radial-gradient(ellipse_at_top_right,hsl(345_45%_94%),transparent_55%),radial-gradient(ellipse_at_bottom_left,hsl(38_60%_93%),transparent_50%)]">
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 pb-28 pt-6 sm:px-6 lg:px-10 lg:pb-10">
        <div className="mx-auto max-w-6xl"><SetupGate>{children}</SetupGate></div>
      </main>
      <MobileNav />
    </div>
  );
}
