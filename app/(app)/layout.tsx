import { MobileNav, Sidebar } from "@/components/planner/nav";
import { SetupGate } from "@/components/planner/setup-gate";
import { AuthGate, TopBar } from "@/components/planner/account-ui";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthGate>
    <div className="flex min-h-screen bg-[radial-gradient(ellipse_at_top_right,#ead9bc66,transparent_55%),radial-gradient(ellipse_at_bottom_left,#f4e3c966,transparent_50%)]">
      <Sidebar />
      <main className="min-w-0 flex-1 px-4 pb-28 pt-0 sm:px-6 lg:px-10 lg:pb-10">
        <TopBar />
        <div className="mx-auto max-w-6xl"><SetupGate>{children}</SetupGate></div>
      </main>
      <MobileNav />
    </div>
    </AuthGate>
  );
}
