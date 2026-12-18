"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { AlertTriangle, ArrowRight, CalendarDays, Flag, MapPin, Wallet } from "lucide-react";
import { Bar, Card, Chip, CHART_COLORS, Donut, Ring, Stat } from "@/components/planner/ui";
import {
  budgetSummary, countdown, criticalPath, daysBetween, fmtDate, fmtMoney, overallProgress, riskLevel, riskScore,
  rsvpStats, timelineStats, todayIso, upcomingPayments,
} from "@/lib/planner/logic";
import { usePlanner } from "@/lib/planner/store";
import { PHASES } from "@/lib/planner/templates";

function Countdown({ date, tz }: { date: string; tz: string }) {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(t); }, []);
  const c = countdown(date, now, tz);
  if (c.past) return <div className="font-display text-3xl">Chúc mừng hạnh phúc! 💐</div>;
  return (
    <div className="flex gap-2 sm:gap-3">
      {([["Ngày", c.days], ["Giờ", c.hours], ["Phút", c.minutes], ["Giây", c.seconds]] as const).map(([l, v]) => (
        <div key={l} className="min-w-[64px] rounded-2xl bg-white/15 px-3 py-2 text-center backdrop-blur sm:min-w-[84px]">
          <div className="font-display text-3xl font-semibold tabular-nums sm:text-5xl">{String(v).padStart(l === "Ngày" ? 1 : 2, "0")}</div>
          <div className="text-[11px] uppercase tracking-widest opacity-80">{l}</div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const d = usePlanner();
  const p = d.profile!;
  const today = todayIso(p.timezone);
  const tl = timelineStats(d.tasks, today);
  const bs = budgetSummary(d.budget, p);
  const rs = rsvpStats(d.guests);
  const prog = overallProgress(d);
  const crit = criticalPath(d.tasks);
  const pays = upcomingPayments(d.budget, 45, today);
  const risks = d.risks.filter((r) => r.status !== "closed").sort((a, b) => riskScore(b) - riskScore(a)).slice(0, 3);
  const cats = Object.entries(bs.byCategory).sort((a, b) => b[1].committed - a[1].committed);
  const daysLeft = daysBetween(today, p.weddingDate);
  const phase = PHASES.find((ph) => daysLeft >= ph.daysBefore) ?? PHASES[PHASES.length - 1];

  return (
    <div className="space-y-6">
      <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[hsl(345_38%_34%)] via-[hsl(345_32%_42%)] to-[hsl(30_45%_45%)] p-6 text-white shadow-xl sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/10 blur-2xl" />
        <div className="pointer-events-none absolute -bottom-20 left-1/3 h-56 w-56 rounded-full bg-amber-200/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <div className="text-xs uppercase tracking-[0.3em] opacity-80">Đếm ngược tới ngày cưới</div>
            <h1 className="mt-2 font-display text-4xl font-semibold sm:text-6xl">{p.partnerA} <span className="text-amber-200">&</span> {p.partnerB}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-sm opacity-90">
              <span className="flex items-center gap-1"><CalendarDays size={15} /> {fmtDate(p.weddingDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</span>
              {p.city && <span className="flex items-center gap-1"><MapPin size={15} /> {p.city}</span>}
              <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-xs">Giai đoạn: {phase.label}</span>
            </div>
          </div>
          <Countdown date={p.weddingDate} tz={p.timezone} />
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tiến độ công việc" value={`${tl.done}/${tl.total}`} hint={tl.overdue.length ? `${tl.overdue.length} việc quá hạn` : "Không có việc quá hạn"} tone={tl.overdue.length ? "warn" : "good"} href="/timeline" />
        <Stat label="Đã cam kết chi" value={fmtMoney(bs.committed, bs.currency, true)} hint={bs.total !== null ? `trên ${fmtMoney(bs.total, bs.currency, true)} ngân sách` : "Chưa đặt ngân sách"} tone={bs.remaining !== null && bs.remaining < 0 ? "bad" : "default"} href="/budget" />
        <Stat label="Còn phải trả" value={fmtMoney(bs.outstanding, bs.currency, true)} hint={`Đã trả ${fmtMoney(bs.paid, bs.currency, true)}`} href="/budget" />
        <Stat label="Khách xác nhận" value={rs.yes} hint={`${rs.pending} chờ trả lời · mục tiêu ${p.guestTarget || "–"}`} href="/guests" />
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Tiến độ tổng thể">
          <div className="flex justify-around py-2">
            <Ring value={prog.timeline} label="Checklist" />
            <Ring value={prog.rsvp} label="RSVP" color="hsl(38 52% 55%)" />
            <Ring value={prog.vendors} label="Nhà cung cấp" color="hsl(150 22% 42%)" />
          </div>
          <div className="mt-3 space-y-2">
            {PHASES.filter((ph) => d.tasks.some((t) => t.phase === ph.key)).map((ph) => {
              const ts = d.tasks.filter((t) => t.phase === ph.key), done = ts.filter((t) => t.status === "done").length;
              return (
                <div key={ph.key} className="text-xs">
                  <div className="mb-0.5 flex justify-between"><span>{ph.label}</span><span className="text-muted-foreground">{done}/{ts.length}</span></div>
                  <Bar value={done} max={ts.length} tone={ph.key === phase.key ? "gold" : "primary"} />
                </div>
              );
            })}
          </div>
        </Card>

        <Card title="Ngân sách" action={<Link href="/budget" className="text-xs text-primary">Chi tiết →</Link>}>
          {cats.length ? (
            <div className="flex flex-col items-center gap-4 sm:flex-row lg:flex-col xl:flex-row">
              <Donut size={150} parts={cats.map(([k, v], i) => ({ label: k, value: v.committed, color: CHART_COLORS[i % CHART_COLORS.length] }))}
                center={<><div className="text-[11px] text-muted-foreground">đã cam kết</div><div className="font-display text-lg font-semibold">{fmtMoney(bs.committed, bs.currency, true)}</div></>} />
              <ul className="w-full min-w-0 flex-1 space-y-1 text-xs">
                {cats.slice(0, 6).map(([k, v], i) => (
                  <li key={k} className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: CHART_COLORS[i % CHART_COLORS.length] }} />
                    <span className="flex-1 truncate">{k}</span><span className="tabular-nums text-muted-foreground">{fmtMoney(v.committed, bs.currency, true)}</span></li>
                ))}
              </ul>
            </div>
          ) : <p className="text-sm text-muted-foreground">Chưa có hạng mục ngân sách.</p>}
          {bs.unconverted > 0 && <p className="mt-2 text-xs text-amber-700">{bs.unconverted} hạng mục khác tiền tệ chưa quy đổi — hãy nhập tỷ giá ở Cài đặt.</p>}
        </Card>

        <Card title="Việc sắp tới" action={<Link href="/timeline" className="text-xs text-primary">Timeline →</Link>}>
          {tl.overdue.length > 0 && (
            <div className="mb-3 flex items-start gap-2 rounded-xl bg-red-50 p-3 text-xs text-red-800">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" /> {tl.overdue.length} việc quá hạn: {tl.overdue.slice(0, 2).map((t) => t.title).join(", ")}{tl.overdue.length > 2 ? "…" : ""}
            </div>
          )}
          <ul className="space-y-2">
            {tl.upcoming.slice(0, 6).map((t) => {
              const dd = daysBetween(today, t.dueDate);
              return (
                <li key={t.id} className="flex items-center gap-3 rounded-xl border bg-white/70 p-2.5">
                  <div className="w-12 shrink-0 text-center"><div className="font-display text-xl font-semibold leading-none">{dd}</div><div className="text-[10px] text-muted-foreground">ngày</div></div>
                  <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{t.milestone && <Flag size={12} className="mr-1 inline text-accent" />}{t.title}</div>
                    <div className="text-[11px] text-muted-foreground">{t.category} · {fmtDate(t.dueDate)}</div></div>
                </li>
              );
            })}
            {!tl.upcoming.length && <li className="text-sm text-muted-foreground">Không còn việc nào. Tuyệt vời!</li>}
          </ul>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Đường găng" className="lg:col-span-2" action={<span className="text-xs text-muted-foreground">chuỗi việc quyết định tiến độ</span>}>
          {crit.length ? (
            <div className="flex flex-wrap items-center gap-1.5">
              {crit.map((id, i) => { const t = d.tasks.find((x) => x.id === id)!; return (
                <span key={id} className="flex items-center gap-1.5">
                  <span className={`rounded-xl border px-2.5 py-1.5 text-xs ${t.dueDate < today ? "border-red-300 bg-red-50" : "bg-white"}`}>
                    <b>{t.title}</b><span className="ml-1 text-muted-foreground">{fmtDate(t.dueDate, { day: "2-digit", month: "2-digit" })}</span>
                  </span>
                  {i < crit.length - 1 && <ArrowRight size={14} className="text-muted-foreground" />}
                </span>
              ); })}
            </div>
          ) : <p className="text-sm text-muted-foreground">Chưa có chuỗi phụ thuộc.</p>}
        </Card>
        <Card title="Thanh toán 45 ngày tới">
          {pays.length ? <ul className="space-y-2 text-sm">{pays.slice(0, 5).map((x) => (
            <li key={x.id} className="flex items-center justify-between gap-2"><span className="truncate"><Wallet size={13} className="mr-1 inline text-accent" />{x.item} · {x.label}</span>
              <span className={`shrink-0 text-xs ${x.days < 0 ? "text-red-700" : "text-muted-foreground"}`}>{fmtMoney(x.amount, x.currency, true)} · {x.days < 0 ? `trễ ${-x.days}n` : `${x.days}n`}</span></li>
          ))}</ul> : <p className="text-sm text-muted-foreground">Không có khoản đến hạn.</p>}
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card title="Các nghi lễ">
          <ul className="divide-y text-sm">{p.ceremonies.map((c) => (
            <li key={c.id} className="flex items-center justify-between py-2"><span>{c.country === "VN" ? "🇻🇳" : "🇯🇵"} {c.name}</span>
              <span className="text-xs text-muted-foreground">{c.date ? fmtDate(c.date) : "chưa chọn ngày"}{c.location ? ` · ${c.location}` : ""}</span></li>
          ))}</ul>
          <Link href="/settings" className="mt-2 inline-block text-xs text-primary">Sửa ngày giờ, địa điểm →</Link>
        </Card>
        <Card title="Rủi ro cần để ý" action={<Link href="/risks" className="text-xs text-primary">Sổ rủi ro →</Link>}>
          <ul className="space-y-2">{risks.map((r) => { const s = riskScore(r), lv = riskLevel(s); return (
            <li key={r.id} className="flex items-center justify-between gap-2 text-sm"><span className="truncate">{r.title}</span>
              <Chip tone={lv === "high" ? "bad" : lv === "medium" ? "warn" : "good"}>{s}</Chip></li>
          ); })}{!risks.length && <li className="text-sm text-muted-foreground">Không có rủi ro mở.</li>}</ul>
        </Card>
      </div>
    </div>
  );
}
