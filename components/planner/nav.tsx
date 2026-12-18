"use client";
import { SyncBadge } from "./sync-ui";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarHeart, CalendarRange, Wallet, Users, Store, Landmark, Palette, Clock, Plane, ShieldAlert,
  Mail, Gift, Settings, MoreHorizontal, LayoutDashboard,
} from "lucide-react";
import { useState } from "react";

export const NAV = [
  { group: "Tổng quan", items: [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }] },
  { group: "Kế hoạch", items: [
    { href: "/timeline", label: "Master Timeline", icon: CalendarRange },
    { href: "/budget", label: "Ngân sách", icon: Wallet },
  ] },
  { group: "Con người", items: [
    { href: "/guests", label: "Khách mời", icon: Users },
    { href: "/vendors", label: "Nhà cung cấp", icon: Store },
  ] },
  { group: "Quyết định", items: [
    { href: "/venues", label: "So sánh địa điểm", icon: Landmark },
    { href: "/concept", label: "Concept & trang trí", icon: Palette },
  ] },
  { group: "Hậu cần", items: [
    { href: "/wedding-day", label: "Ngày cưới", icon: Clock },
    { href: "/travel", label: "Di chuyển Nhật – Việt", icon: Plane },
    { href: "/risks", label: "Rủi ro", icon: ShieldAlert },
  ] },
  { group: "Khách & sau cưới", items: [
    { href: "/invitation", label: "Thiệp điện tử", icon: Mail },
    { href: "/post-wedding", label: "Sau cưới", icon: Gift },
  ] },
  { group: "", items: [{ href: "/settings", label: "Cài đặt & sao lưu", icon: Settings }] },
];

const MOBILE = ["/dashboard", "/timeline", "/budget", "/guests"];
const SHORT: Record<string, string> = { "/dashboard": "Tổng quan", "/timeline": "Việc cần làm", "/budget": "Ngân sách", "/guests": "Khách mời" };

export function Sidebar() {
  const path = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r bg-white/60 px-3 py-5 backdrop-blur lg:flex">
      <Link href="/dashboard" className="mb-5 flex items-center gap-2 px-2">
        <span className="grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground"><CalendarHeart size={18} /></span>
        <span className="font-display text-xl font-semibold shimmer-gold">Wedding Planner</span>
      </Link>
      <nav className="flex-1 space-y-4 overflow-y-auto">
        {NAV.map((g) => (
          <div key={g.group || "x"}>
            {g.group && <div className="mb-1 px-2 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">{g.group}</div>}
            {g.items.map((it) => {
              const active = path === it.href;
              const Icon = it.icon;
              return (
                <Link key={it.href} href={it.href}
                  className={`flex items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm transition ${active ? "bg-primary text-primary-foreground shadow-sm" : "hover:bg-secondary"}`}>
                  <Icon size={16} /> {it.label}
                </Link>
              );
            })}
          </div>
        ))}
      </nav>
      <div className="px-2"><SyncBadge /></div>
    </aside>
  );
}

export function MobileNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const all = NAV.flatMap((g) => g.items);
  return (
    <>
      {open && (
        <div className="fixed inset-0 z-40 bg-black/30 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-x-0 bottom-0 rounded-t-3xl bg-background p-4 pb-24" onClick={(e) => e.stopPropagation()}>
            <div className="mb-3 flex justify-center"><SyncBadge /></div>
            <div className="grid grid-cols-3 gap-2">
              {all.map((it) => { const Icon = it.icon; return (
                <Link key={it.href} href={it.href} onClick={() => setOpen(false)}
                  className={`flex flex-col items-center gap-1 rounded-2xl border p-3 text-center text-xs ${path === it.href ? "border-primary bg-primary/5 text-primary" : "bg-white"}`}>
                  <Icon size={20} /> {it.label}
                </Link>
              ); })}
            </div>
          </div>
        </div>
      )}
      <nav className="fixed inset-x-0 bottom-0 z-50 flex border-t bg-white/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden">
        {all.filter((i) => MOBILE.includes(i.href)).map((it) => { const Icon = it.icon; return (
          <Link key={it.href} href={it.href} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${path === it.href ? "text-primary" : "text-muted-foreground"}`}>
            <Icon size={20} /> {SHORT[it.href] ?? it.label}
          </Link>
        ); })}
        <button onClick={() => setOpen(!open)} className={`flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] ${open ? "text-primary" : "text-muted-foreground"}`}>
          <MoreHorizontal size={20} /> Thêm
        </button>
      </nav>
    </>
  );
}
