"use client";
// One page: a few answers on top → one button → the full plan below (who to contact, who does it,
// average cost, deadlines, photo ideas). Everything generated stays editable.
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Check, ChevronDown, ExternalLink, Globe, Loader2, MapPin, Pencil, Phone, RefreshCw, Search, Sparkles, Wand2,
} from "lucide-react";
import { update, usePlanner, patch } from "@/lib/planner/store";
import { briefFromProfile, briefProblems, defaultBrief, generatePlan, needDeadline } from "@/lib/planner/generate";
import { NEEDS, PRIORITIES, STYLES, mapsSearchUrl, photoTopics, type Need } from "@/lib/planner/market";
import { findPhotos, findVendors } from "@/lib/planner/discover";
import { convert, countdown, daysBetween, fmtDate, fmtMoney, todayIso } from "@/lib/planner/logic";
import { CEREMONY_KINDS } from "@/lib/planner/templates";
import type { Brief, BudgetItem, Currency, PlannerData, Vendor } from "@/lib/planner/types";
import { Chip, Field, NumberInput } from "./ui";
import { Logo } from "./logo";

type StepState = "wait" | "run" | "ok" | "fail";
interface Step { label: string; state: StepState; note?: string }

export function PlanBuilder() {
  const data = usePlanner();
  const initial = data.brief ?? (data.profile ? briefFromProfile(data.profile) : defaultBrief());
  const [b, setB] = useState<Brief>(initial);
  const [online, setOnline] = useState(true);
  const [editing, setEditing] = useState(!data.brief && !data.profile);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const busy = steps?.some((s) => s.state === "run" || s.state === "wait") ?? false;
  const problems = briefProblems(b);

  async function run() {
    const today = todayIso(b.country === "JP" ? "Asia/Tokyo" : "Asia/Ho_Chi_Minh");
    const cities: { country: "VN" | "JP"; city: string }[] = [];
    if (b.country !== "JP") cities.push({ country: "VN", city: b.cityVN.trim() });
    if (b.country !== "VN") cities.push({ country: "JP", city: b.cityJP.trim() });
    const list: Step[] = [
      { label: "Lập lộ trình việc cần làm theo ngày cưới", state: "run" },
      { label: "Tính chi phí bình quân từng hạng mục", state: "wait" },
      ...(online ? cities.map((c) => ({ label: `Tìm nhà cung cấp quanh ${c.city}`, state: "wait" as StepState })) : []),
      ...(online ? [{ label: "Chọn 3–4 ảnh mẫu cho từng mục", state: "wait" as StepState }] : []),
    ];
    const set = (i: number, state: StepState, note?: string) => { list[i] = { ...list[i], state, note }; setSteps([...list]); };
    setSteps([...list]);
    let taskCount = 0;
    update((d) => { const next = generatePlan(d, b, today); taskCount = next.tasks.length; return next; });
    set(0, "ok", `${taskCount} việc`);
    set(1, "ok", `${NEEDS.filter((n) => n.when(b)).length} hạng mục`);
    setEditing(false);
    if (!online) return;
    // Map search per city and photo search run side by side (different free services).
    const discovery: NonNullable<PlannerData["suggestions"]>["discovery"] = [];
    const pIdx = list.length - 1;
    const vendorJobs = cities.map(async ({ country, city }, i) => {
      const idx = 2 + i;
      set(idx, "run");
      try {
        const { vendors } = await findVendors(b, country, city);
        update((d) => mergeVendors(d, vendors, country));
        set(idx, vendors.length ? "ok" : "fail", vendors.length ? `${vendors.length} gợi ý` : "bản đồ chưa có dữ liệu");
        discovery.push({ city, at: new Date().toISOString(), status: vendors.length ? "ok" : "partial", note: `${vendors.length} gợi ý` });
      } catch (e) {
        set(idx, "fail", e instanceof Error ? e.message : "lỗi mạng");
        discovery.push({ city, at: new Date().toISOString(), status: "failed", note: "Không tải được bản đồ" });
      }
    });
    const photoJob = (async () => {
      set(pIdx, "run");
      const photos = await findPhotos(b);
      const n = Object.values(photos).reduce((sum, x) => sum + x.length, 0);
      update((d) => ({ ...d, suggestions: { generatedAt: new Date().toISOString(), photos, picked: d.suggestions?.picked ?? {}, discovery: d.suggestions?.discovery ?? [] } }));
      set(pIdx, n ? "ok" : "fail", n ? `${n} ảnh` : "dịch vụ ảnh đang bận, bấm \"Gợi ý khác\" sau");
    })();
    await Promise.all([...vendorJobs, photoJob]);
    update((d) => (d.suggestions ? { ...d, suggestions: { ...d.suggestions, discovery } } : d));
  }

  return (
    <div className="space-y-6">
      <section className="card-soft overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b bg-gradient-to-r from-primary/10 via-white to-accent/15 px-5 py-4">
          <Logo size={44} />
          <div className="min-w-0 flex-1">
            <h1 className="title-sparkle inline-block font-display text-2xl font-semibold shimmer-gold sm:text-3xl">Kế hoạch cưới trọn gói</h1>
            <p className="text-sm text-muted-foreground">Trả lời vài câu, app tự lên lộ trình, tìm nhà cung cấp, ước tính chi phí và gợi ý ảnh mẫu.</p>
          </div>
          {!editing && <button className="btn-ghost" onClick={() => setEditing(true)}><Pencil size={15} /> Sửa thông tin</button>}
        </div>
        {editing ? (
          <BriefForm b={b} setB={setB} online={online} setOnline={setOnline} problems={problems} busy={busy}
            hasPlan={!!data.profile} onRun={run} />
        ) : (
          <BriefSummary b={data.brief ?? b} />
        )}
        {steps && <Progress steps={steps} />}
      </section>
      {data.profile && data.brief && <PlanResult data={data} />}
    </div>
  );
}

function mergeVendors(d: PlannerData, found: Vendor[], country: "VN" | "JP"): PlannerData {
  const keysOfCountry = new Set(NEEDS.filter((n) => n.country === country || (n.key === "travel" && country === "VN")).map((n) => n.key));
  const kept = d.vendors.filter((v) => !(v.auto && v.need && keysOfCountry.has(v.need)));
  const names = new Set(kept.map((v) => `${v.need}|${v.name}`));
  return { ...d, vendors: [...kept, ...found.filter((v) => !names.has(`${v.need}|${v.name}`))] };
}

// ------------------------------------------------------------------ form
function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl border bg-white/70 p-1">
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)}
          className={`flex-1 rounded-lg px-2 py-1.5 text-sm transition ${value === o.v ? "bg-primary text-primary-foreground shadow-sm" : "hover:bg-secondary"}`}>{o.l}</button>
      ))}
    </div>
  );
}

function Toggle({ on, children, onClick }: { on: boolean; children: React.ReactNode; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`rounded-full border px-3 py-1.5 text-sm transition ${on ? "border-primary bg-primary/10 font-medium text-primary" : "bg-white/70 hover:border-primary/40"}`}>
      {on && <Check size={13} className="mr-1 inline" />}{children}
    </button>
  );
}

function BriefForm({ b, setB, online, setOnline, problems, busy, hasPlan, onRun }: {
  b: Brief; setB: (f: (x: Brief) => Brief) => void; online: boolean; setOnline: (v: boolean) => void;
  problems: string[]; busy: boolean; hasPlan: boolean; onRun: () => void;
}) {
  const set = <K extends keyof Brief>(k: K, v: Brief[K]) => setB((x) => ({ ...x, [k]: v }));
  const toggle = (k: "priorities" | "ceremonies", v: string, max = 99) => setB((x) => {
    const has = x[k].includes(v);
    if (!has && x[k].length >= max) return x;
    return { ...x, [k]: has ? x[k].filter((y) => y !== v) : [...x[k], v] };
  });
  const kinds = CEREMONY_KINDS.filter((c) => b.country === "both" || c.country === b.country);
  return (
    <div className="space-y-5 p-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Cô dâu"><input className="input-soft" value={b.partnerA} onChange={(e) => set("partnerA", e.target.value)} placeholder="Tên cô dâu" /></Field>
        <Field label="Chú rể"><input className="input-soft" value={b.partnerB} onChange={(e) => set("partnerB", e.target.value)} placeholder="Tên chú rể" /></Field>
        <Field label={b.dateFlexible ? "Tháng dự kiến" : "Ngày cưới"}>
          {b.dateFlexible
            ? <input type="month" className="input-soft" value={b.date.slice(0, 7)} onChange={(e) => set("date", e.target.value ? `${e.target.value}-15` : "")} />
            : <input type="date" className="input-soft" value={b.date} onChange={(e) => set("date", e.target.value)} />}
        </Field>
        <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={b.dateFlexible} onChange={(e) => set("dateFlexible", e.target.checked)} /> Chưa chốt ngày, chỉ biết tháng</label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Tổ chức ở">
          <Seg value={b.country} onChange={(v) => setB((x) => ({ ...x, country: v, currency: v === "JP" ? "JPY" : x.currency,
            ceremonies: v === "JP" ? ["kyoshiki", "hiroen"] : v === "VN" ? ["an-hoi", "vu-quy", "thanh-hon", "tiec-vn"] : ["an-hoi", "vu-quy", "thanh-hon", "tiec-vn", "hiroen"] }))}
            options={[{ v: "VN", l: "Việt Nam" }, { v: "JP", l: "Nhật" }, { v: "both", l: "Cả hai" }]} />
        </Field>
        {b.country !== "JP" && <Field label="Thành phố ở Việt Nam"><input className="input-soft" value={b.cityVN} onChange={(e) => set("cityVN", e.target.value)} placeholder="VD: Hà Nội" /></Field>}
        {b.country !== "VN" && <Field label="Thành phố ở Nhật"><input className="input-soft" value={b.cityJP} onChange={(e) => set("cityJP", e.target.value)} placeholder="VD: Tokyo" /></Field>}
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-6">
        <Field label="Khách nhà gái"><NumberInput value={b.guestsBride} onChange={(n) => set("guestsBride", n)} /></Field>
        <Field label="Khách nhà trai"><NumberInput value={b.guestsGroom} onChange={(n) => set("guestsGroom", n)} /></Field>
        <Field label="Khách phía Nhật"><NumberInput value={b.guestsFromJP} onChange={(n) => set("guestsFromJP", n)} /></Field>
        <Field label="Ngân sách tổng (không bắt buộc)"><NumberInput value={b.budget} onChange={(n) => set("budget", n)} placeholder="Để trống = theo thị trường" /></Field>
        <Field label="Tiền tệ">
          <Seg value={b.currency} onChange={(v) => set("currency", v as Currency)} options={[{ v: "VND", l: "VND" }, { v: "JPY", l: "JPY" }]} />
        </Field>
        <Field label="Mức chi">
          <Seg value={b.tier} onChange={(v) => set("tier", v)} options={[{ v: "tight", l: "Tiết kiệm" }, { v: "mid", l: "Vừa" }, { v: "comfort", l: "Cao" }]} />
        </Field>
      </div>

      <div>
        <div className="mb-2 text-xs font-medium text-muted-foreground">Phong cách</div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {STYLES.map((s) => (
            <button key={s.key} type="button" onClick={() => set("style", s.key)}
              className={`rounded-xl border p-2 text-left transition ${b.style === s.key ? "border-primary ring-2 ring-primary/20" : "bg-white/70 hover:border-primary/40"}`}>
              <div className="mb-1.5 flex h-6 overflow-hidden rounded-md">{s.palette.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</div>
              <div className="text-xs font-medium">{s.label}</div>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <div>
          <div className="mb-2 text-xs font-medium text-muted-foreground">Ưu tiên nhất (chọn tối đa 3, được dành thêm ngân sách)</div>
          <div className="flex flex-wrap gap-2">{PRIORITIES.map((p) => <Toggle key={p.key} on={b.priorities.includes(p.key)} onClick={() => toggle("priorities", p.key, 3)}>{p.label}</Toggle>)}</div>
        </div>
        <div>
          <div className="mb-2 text-xs font-medium text-muted-foreground">Nghi lễ sẽ tổ chức</div>
          <div className="flex flex-wrap gap-2">{kinds.map((c) => <Toggle key={c.kind} on={b.ceremonies.includes(c.kind)} onClick={() => toggle("ceremonies", c.kind)}>{c.name}</Toggle>)}</div>
        </div>
      </div>

      <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center">
        <label className="flex flex-1 items-start gap-2 text-xs text-muted-foreground">
          <input type="checkbox" className="mt-0.5" checked={online} onChange={(e) => setOnline(e.target.checked)} />
          <span>Tự tìm nhà cung cấp (OpenStreetMap) và ảnh mẫu (Openverse). Chỉ gửi tên thành phố và từ khoá phong cách, không gửi tên, ngày hay ngân sách.</span>
        </label>
        {problems.length > 0 && <span className="text-xs text-amber-700">{problems[0]}</span>}
        <button className="btn-primary px-6 py-3 text-base" disabled={busy || problems.length > 0} onClick={onRun}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Wand2 size={18} />} {hasPlan ? "Cập nhật kế hoạch" : "Tạo kế hoạch trọn gói"}
        </button>
      </div>
      {hasPlan && <p className="-mt-2 text-right text-[11px] text-muted-foreground">Mục bạn đã sửa hoặc đánh dấu sẽ được giữ nguyên.</p>}
    </div>
  );
}

function BriefSummary({ b }: { b: Brief }) {
  const style = STYLES.find((s) => s.key === b.style);
  const where = [b.country !== "JP" && b.cityVN, b.country !== "VN" && b.cityJP].filter(Boolean).join(" + ");
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 px-5 py-3 text-sm">
      <span className="font-medium">{b.partnerA} & {b.partnerB}</span>
      <span>{b.dateFlexible ? `Tháng ${b.date.slice(5, 7)}/${b.date.slice(0, 4)}` : fmtDate(b.date)}</span>
      <span><MapPin size={13} className="mr-1 inline" />{where}</span>
      <span>{b.guestsBride + b.guestsGroom} khách{b.guestsFromJP ? ` (${b.guestsFromJP} từ Nhật)` : ""}</span>
      {b.budget > 0 && <span>{fmtMoney(b.budget, b.currency)}</span>}
      <span>{style?.label}</span>
    </div>
  );
}

function Progress({ steps }: { steps: Step[] }) {
  return (
    <ol className="grid gap-1.5 border-t bg-secondary/40 px-5 py-3 text-sm sm:grid-cols-2">
      {steps.map((s) => (
        <li key={s.label} className="flex items-center gap-2">
          {s.state === "run" ? <Loader2 size={15} className="animate-spin text-primary" /> : s.state === "ok" ? <Check size={15} className="text-emerald-600" />
            : s.state === "fail" ? <span className="text-amber-600">!</span> : <span className="h-3 w-3 rounded-full border" />}
          <span className={s.state === "wait" ? "text-muted-foreground" : ""}>{s.label}</span>
          {s.note && <span className="text-xs text-muted-foreground">· {s.note}</span>}
        </li>
      ))}
    </ol>
  );
}

// ---------------------------------------------------------------- result
function PlanResult({ data }: { data: PlannerData }) {
  const p = data.profile!, b = data.brief!;
  const today = todayIso(p.timezone);
  const cd = countdown(p.weddingDate, new Date(), p.timezone);
  const rows = useMemo(() => data.budget.filter((x) => x.need && x.need !== "contingency"), [data.budget]);
  const toCur = (amount: number, cur: Currency) => convert(amount, cur, b.currency, p.fx);
  const sum = (f: (x: BudgetItem) => number) => data.budget.reduce((s, x) => s + (toCur(f(x), x.currency) ?? 0), 0);
  const total = sum((x) => (x.contract > 0 ? x.contract : x.estimate));
  const low = sum((x) => x.low ?? x.estimate), high = sum((x) => x.high ?? x.estimate);
  const found = data.vendors.filter((v) => v.source === "osm").length;
  const next = data.tasks.filter((t) => t.status !== "done").sort((a, c) => a.dueDate.localeCompare(c.dueDate)).slice(0, 6);

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label="Còn lại" value={cd.past ? "Đã qua" : `${cd.days} ngày`} hint={fmtDate(p.weddingDate)} />
        <Tile label="Tổng chi phí ước tính" value={fmtMoney(total, b.currency, true)} hint={`Khoảng ${fmtMoney(low, b.currency, true)} – ${fmtMoney(high, b.currency, true)}`}
          tone={b.budget > 0 && total > b.budget ? "warn" : "default"} />
        <Tile label="So với ngân sách" value={b.budget > 0 ? `${Math.round((100 * total) / b.budget)}%` : "Chưa đặt"}
          hint={b.budget > 0 ? (total > b.budget ? `Vượt ${fmtMoney(total - b.budget, b.currency, true)}` : `Còn dư ${fmtMoney(b.budget - total, b.currency, true)}`) : "Theo giá thị trường"}
          tone={b.budget > 0 && total > b.budget ? "warn" : "good"} />
        <Tile label="Nhà cung cấp gợi ý" value={String(found)} hint={`cho ${rows.length} hạng mục`} />
      </div>

      <VendorTable data={data} rows={rows} today={today} />
      <PhotoIdeas data={data} />

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card-soft p-5">
          <SectionHead title="Việc cần làm sớm nhất" href="/timeline" link="Toàn bộ lộ trình" />
          <ul className="divide-y">
            {next.map((t) => {
              const d = daysBetween(today, t.dueDate);
              return (
                <li key={t.id} className="flex items-start gap-3 py-2.5">
                  <input type="checkbox" className="mt-1" checked={t.status === "done"} onChange={() => patch("tasks", t.id, { status: "done" })} aria-label={`Xong: ${t.title}`} />
                  <div className="min-w-0 flex-1"><div className="text-sm font-medium">{t.title}</div><div className="line-clamp-2 text-xs text-muted-foreground">{t.detail}</div></div>
                  <Chip tone={d < 0 ? "bad" : d <= 14 ? "warn" : "default"}>{d < 0 ? `trễ ${-d} ngày` : d === 0 ? "hôm nay" : fmtDate(t.dueDate)}</Chip>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="card-soft space-y-4 p-5">
          <SectionHead title="Phong cách & trang trí" href="/concept" link="Chỉnh concept" />
          <div className="flex h-10 overflow-hidden rounded-xl">{data.concept.palette.map((c) => <span key={c} className="flex-1" style={{ background: c }} title={c} />)}</div>
          <div className="flex flex-wrap gap-1.5">{data.concept.decor.map((d) => <Chip key={d.id}>{d.name}</Chip>)}</div>
          <SectionHead title="Rủi ro cần để ý" href="/risks" link="Xem tất cả" />
          <ul className="space-y-1.5 text-sm">
            {[...data.risks].sort((x, y) => y.likelihood * y.impact - x.likelihood * x.impact).slice(0, 3).map((r) => (
              <li key={r.id}><span className="font-medium">{r.title}:</span> <span className="text-muted-foreground">{r.mitigation}</span></li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2 pt-1">
            <Link className="btn-ghost" href="/wedding-day">Kịch bản ngày cưới ({data.day.length} mốc)</Link>
            <Link className="btn-ghost" href="/invitation">Thiệp mời soạn sẵn</Link>
            {data.trips.length > 0 && <Link className="btn-ghost" href="/travel">Di chuyển Nhật–Việt</Link>}
            <Link className="btn-ghost" href="/guests">Khách & {data.tables.length} bàn</Link>
          </div>
        </div>
      </section>
    </>
  );
}

function Tile({ label, value, hint, tone = "default" }: { label: string; value: string; hint?: string; tone?: "default" | "good" | "warn" }) {
  const c = tone === "warn" ? "text-amber-700" : tone === "good" ? "text-emerald-700" : "text-foreground";
  return (
    <div className="card-soft p-4">
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className={`mt-1 font-display text-2xl font-semibold ${c}`}>{value}</div>
      {hint && <div className="mt-0.5 text-xs text-muted-foreground">{hint}</div>}
    </div>
  );
}

function SectionHead({ title, href, link }: { title: string; href?: string; link?: string }) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <h2 className="font-display text-lg font-semibold">{title}</h2>
      {href && <Link href={href} className="text-xs font-medium text-primary hover:underline">{link} →</Link>}
    </div>
  );
}

// ------------------------------------------------------ vendors & costs
function VendorTable({ data, rows, today }: { data: PlannerData; rows: BudgetItem[]; today: string }) {
  const [open, setOpen] = useState<string | null>(null);
  const b = data.brief!, p = data.profile!;
  return (
    <section className="card-soft overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-2 px-5 pt-5">
        <div>
          <h2 className="font-display text-xl font-semibold">Ai làm gì, liên hệ ai, bao nhiêu tiền</h2>
          <p className="text-xs text-muted-foreground">Bấm vào một dòng để xem nhà cung cấp gợi ý, câu hỏi nên hỏi và sửa số tiền. Giá là mức tham khảo thị trường, không phải báo giá.</p>
        </div>
        <Link href="/budget" className="text-xs font-medium text-primary hover:underline">Ngân sách chi tiết →</Link>
      </div>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="hidden bg-secondary/50 text-left text-xs text-muted-foreground md:table-header-group">
            <tr><th className="px-5 py-2 font-medium">Hạng mục</th><th className="px-3 py-2 font-medium">Liên hệ ai</th><th className="px-3 py-2 font-medium">Bên nào làm</th>
              <th className="px-3 py-2 text-right font-medium">Bình quân</th><th className="px-3 py-2 font-medium">Đặt trước</th><th className="w-8" /></tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const need = NEEDS.find((n) => n.key === row.need);
              const cands = data.vendors.filter((v) => v.need === row.need);
              const chosen = data.vendors.find((v) => v.id === row.vendorId);
              const deadline = need ? needDeadline(need, p.weddingDate, today) : "";
              const isOpen = open === row.id;
              return (
                <RowGroup key={row.id} row={row} need={need} cands={cands} chosen={chosen} deadline={deadline} today={today}
                  isOpen={isOpen} onToggle={() => setOpen(isOpen ? null : row.id)} brief={b} />
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RowGroup({ row, need, cands, chosen, deadline, today, isOpen, onToggle, brief }: {
  row: BudgetItem; need?: Need; cands: Vendor[]; chosen?: Vendor; deadline: string; today: string; isOpen: boolean; onToggle: () => void; brief: Brief;
}) {
  const city = need?.country === "JP" ? brief.cityJP : brief.cityVN;
  const days = deadline ? daysBetween(today, deadline) : 0;
  const amount = row.contract > 0 ? row.contract : row.estimate;
  return (
    <>
      <tr onClick={onToggle} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle(); } }}
        tabIndex={0} role="button" aria-expanded={isOpen}
        className={`grid cursor-pointer grid-cols-[1fr_auto] gap-x-3 border-t px-5 py-3 transition hover:bg-secondary/40 md:table-row md:px-0 md:py-0 ${isOpen ? "bg-secondary/50" : ""}`}>
        <td className="md:px-5 md:py-3">
          <div className="font-medium">{row.name}</div>
          <div className="text-xs text-muted-foreground">{row.category}{row.auto === false && <span className="ml-1.5 text-primary">· của bạn</span>}</div>
        </td>
        <td className="hidden text-xs md:table-cell md:px-3 md:py-3">{need?.who ?? "—"}</td>
        <td className="col-span-2 row-start-2 mt-1 text-xs md:col-span-1 md:row-start-auto md:mt-0 md:px-3 md:py-3 md:text-sm">
          {chosen ? <span className="font-medium text-emerald-700"><Check size={13} className="mr-1 inline" />{chosen.name}</span>
            : cands.length ? <span>{cands[0].name}{cands.length > 1 && <span className="text-muted-foreground"> + {cands.length - 1} gợi ý khác</span>}</span>
              : <span className="text-muted-foreground">Chưa có gợi ý · tìm trên Maps</span>}
        </td>
        <td className="text-right md:px-3 md:py-3">
          <div className="font-semibold tabular-nums">{fmtMoney(amount, row.currency, true)}</div>
          {row.low !== undefined && row.contract === 0 && <div className="text-[11px] text-muted-foreground">{fmtMoney(row.low, row.currency, true)}–{fmtMoney(row.high ?? row.low, row.currency, true)}</div>}
        </td>
        <td className="hidden md:table-cell md:px-3 md:py-3">{deadline && <Chip tone={days <= 0 ? "bad" : days <= 30 ? "warn" : "default"}>{days <= 0 ? "Ngay bây giờ" : fmtDate(deadline)}</Chip>}</td>
        <td className="hidden pr-4 md:table-cell"><ChevronDown size={16} className={`transition ${isOpen ? "rotate-180" : ""}`} /></td>
      </tr>
      {isOpen && (
        <tr className="block border-t bg-secondary/25 md:table-row">
          <td colSpan={6} className="block px-5 py-4 md:table-cell">
            <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
              <div className="space-y-2">
                <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nhà cung cấp gợi ý gần {city}</div>
                {cands.length === 0 && <p className="text-sm text-muted-foreground">Bản đồ mở chưa có dữ liệu cho hạng mục này. Tìm nhanh trên Google Maps bên dưới, rồi thêm vào trang Nhà cung cấp.</p>}
                {cands.map((v) => <Candidate key={v.id} v={v} chosen={chosen?.id === v.id} row={row} />)}
                {need && (
                  <a className="btn-ghost w-full sm:w-auto" href={mapsSearchUrl(need.search, city)} target="_blank" rel="noopener noreferrer">
                    <Search size={14} /> Tìm thêm &quot;{need.search}&quot; trên Google Maps <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <div className="space-y-3">
                <div>
                  <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Liên hệ</div>
                  <p className="text-sm">{need?.who}</p>
                </div>
                {need && (
                  <div>
                    <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Nên hỏi</div>
                    <ul className="list-disc space-y-1 pl-4 text-sm">{need.ask.map((q) => <li key={q}>{q}</li>)}</ul>
                  </div>
                )}
                <div className="grid grid-cols-2 gap-2">
                  <Field label={`Dự tính (${row.currency})`}><NumberInput value={row.estimate} onChange={(n) => patch("budget", row.id, { estimate: n })} /></Field>
                  <Field label="Đã chốt hợp đồng"><NumberInput value={row.contract} onChange={(n) => patch("budget", row.id, { contract: n })} placeholder="Chưa" /></Field>
                </div>
                <p className="text-[11px] text-muted-foreground">{row.notes}</p>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function Candidate({ v, chosen, row }: { v: Vendor; chosen: boolean; row: BudgetItem }) {
  const choose = () => {
    patch("budget", row.id, { vendorId: chosen ? null : v.id });
    patch("vendors", v.id, { status: chosen ? "research" : "contacted" });
  };
  return (
    <div className={`rounded-xl border bg-white/80 p-3 ${chosen ? "border-emerald-500 ring-2 ring-emerald-500/15" : ""}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-medium">{v.name}</div>
          <div className="text-xs text-muted-foreground">{[v.address, v.distanceKm !== undefined ? `cách trung tâm ${v.distanceKm} km` : ""].filter(Boolean).join(" · ")}</div>
        </div>
        <button className={chosen ? "btn-primary shrink-0 px-3 py-1.5 text-xs" : "btn-ghost shrink-0 px-3 py-1.5 text-xs"} onClick={choose}>
          {chosen ? <><Check size={13} /> Đã chọn</> : "Chọn bên này"}
        </button>
      </div>
      <div className="mt-2 flex flex-wrap gap-3 text-xs">
        {v.phone && <a className="text-primary hover:underline" href={`tel:${v.phone.replace(/[^\d+]/g, "")}`}><Phone size={12} className="mr-1 inline" />{v.phone}</a>}
        {v.website && <a className="text-primary hover:underline" href={v.website.startsWith("http") ? v.website : `https://${v.website}`} target="_blank" rel="noopener noreferrer"><Globe size={12} className="mr-1 inline" />Website</a>}
        {v.mapUrl && <a className="text-primary hover:underline" href={v.mapUrl} target="_blank" rel="noopener noreferrer"><MapPin size={12} className="mr-1 inline" />Bản đồ</a>}
        {!v.phone && !v.website && <span className="text-muted-foreground">Chưa có số điện thoại công khai, xem trên bản đồ</span>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------- photo ideas
function PhotoIdeas({ data }: { data: PlannerData }) {
  const b = data.brief!;
  const s = data.suggestions;
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const topics = photoTopics(b);
  async function more() {
    setLoading(true);
    const photos = await findPhotos(b, page + 1);
    setPage(page + 1);
    update((d) => ({ ...d, suggestions: { generatedAt: new Date().toISOString(), discovery: d.suggestions?.discovery ?? [], picked: d.suggestions?.picked ?? {}, photos } }));
    setLoading(false);
  }
  function pick(topic: string, id: string) {
    update((d) => {
      const opt = d.suggestions?.photos[topic]?.find((x) => x.id === id);
      const sug = d.suggestions!;
      const was = sug.picked[topic];
      const mood = d.concept.mood.filter((m) => m.tag !== `ảnh mẫu:${topic}`);
      const picked = { ...sug.picked };
      if (was === id) delete picked[topic];
      else { picked[topic] = id; if (opt) mood.push({ id: opt.id, url: opt.thumb, tag: `ảnh mẫu:${topic}`, note: `${opt.title}${opt.creator ? ` · ${opt.creator}` : ""} · ${opt.license}` }); }
      return { ...d, suggestions: { ...sug, picked }, concept: { ...d.concept, mood } };
    });
  }
  return (
    <section className="card-soft p-5">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="font-display text-xl font-semibold">Ảnh mẫu gợi ý</h2>
          <p className="text-xs text-muted-foreground">Mỗi mục 3–4 lựa chọn theo phong cách bạn chọn. Bấm để chọn, ảnh được lưu vào bảng cảm hứng (Concept).</p>
        </div>
        {s && <button className="btn-ghost" disabled={loading} onClick={more}>{loading ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />} Gợi ý khác</button>}
      </div>
      {!s ? (
        <p className="text-sm text-muted-foreground">Bật &quot;Tự tìm nhà cung cấp và ảnh mẫu&quot; rồi bấm Cập nhật kế hoạch để nhận gợi ý ảnh.</p>
      ) : (
        <div className="space-y-5">
          {topics.map((t) => {
            const list = s.photos[t.key] ?? [];
            return (
              <div key={t.key}>
                <div className="mb-2 flex items-center gap-2 text-sm font-medium"><Sparkles size={14} className="text-accent" />{t.label}
                  {s.picked[t.key] && <Chip tone="good">đã chọn</Chip>}</div>
                {list.length === 0 ? <p className="text-xs text-muted-foreground">Chưa tải được ảnh cho mục này.</p> : (
                  <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                    {list.map((o) => {
                      const on = s.picked[t.key] === o.id;
                      return (
                        <figure key={o.id} className="group">
                          <button type="button" onClick={() => pick(t.key, o.id)} aria-pressed={on}
                            className={`relative block aspect-[4/5] w-full overflow-hidden rounded-xl border bg-muted transition ${on ? "ring-4 ring-primary/50" : "hover:ring-2 hover:ring-primary/30"}`}>
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={o.thumb} alt={o.title} loading="lazy" referrerPolicy="no-referrer" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                            {on && <span className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-full bg-primary text-primary-foreground"><Check size={15} /></span>}
                          </button>
                          <figcaption className="mt-1 truncate text-[10px] text-muted-foreground">
                            <a href={o.landing} target="_blank" rel="noopener noreferrer" className="hover:underline">{o.creator || o.title}</a> · {o.license}
                          </figcaption>
                        </figure>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
          <p className="text-[11px] text-muted-foreground">Ảnh từ Openverse (giấy phép Creative Commons), chỉ dùng làm cảm hứng; ghi nguồn khi chia sẻ.</p>
        </div>
      )}
    </section>
  );
}
