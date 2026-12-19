"use client";
// One page: a few answers on top → one button → the full plan below (who to contact, who does it,
// average cost, deadlines, photo ideas). Everything generated stays editable.
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  Check, ChevronDown, ExternalLink, FileDown, Globe, Loader2, MapPin, Pencil, Phone, RefreshCw, Search, Sparkles, Star, Wand2,
} from "lucide-react";
import { update, usePlanner, patch } from "@/lib/planner/store";
import { briefFromProfile, briefProblems, defaultBrief, generatePlan, needDeadline, withGuestTotal } from "@/lib/planner/generate";
import { COURSES, NEEDS, PRIORITIES, STYLES, VIEWS, isVenueNeed, mapsSearchUrl, photoTopics, type Need } from "@/lib/planner/market";
import { menuTotals } from "@/lib/planner/menu";
import { findPhotos, findVendors } from "@/lib/planner/discover";
import { countdown, daysBetween, fmtDate, fmtMoney, todayIso } from "@/lib/planner/logic";
import { CEREMONY_KINDS } from "@/lib/planner/templates";
import type { Brief, BudgetItem, Currency, MenuChoice, MenuDrink, PlannerData, Vendor } from "@/lib/planner/types";
import { Chip, Field, NumberInput } from "./ui";
import { itemAmount, optionsFor, planTotals, sortedItems, vendorPrice } from "@/lib/planner/plan-view";
import { SEGMENT_LABEL } from "@/lib/planner/pricing";
import { Logo } from "./logo";
import { calendarForPlan } from "@/lib/planner/calendar";

type StepState = "wait" | "run" | "ok" | "fail";
interface Step { label: string; state: StepState; note?: string }

export function PlanBuilder() {
  const data = usePlanner();
  const initial = data.brief ?? (data.profile ? briefFromProfile(data.profile) : defaultBrief());
  const [b, setB] = useState<Brief>(initial);
  const [online, setOnline] = useState(true);
  // A plan made with the old wizard has no brief yet: open the form so one click upgrades it.
  const [editing, setEditing] = useState(!data.brief);
  const [steps, setSteps] = useState<Step[] | null>(null);
  const busy = steps?.some((s) => s.state === "run" || s.state === "wait") ?? false;
  const problems = briefProblems(b);

  async function run() {
    const today = todayIso(b.country === "JP" ? "Asia/Tokyo" : "Asia/Ho_Chi_Minh");
    const list: Step[] = [
      { label: "Lập lộ trình việc cần làm theo ngày cưới", state: "run" },
      { label: "Tính chi phí bình quân từng hạng mục", state: "wait" },
    ];
    const set = (i: number, state: StepState, note?: string) => { list[i] = { ...list[i], state, note }; setSteps([...list]); };
    setSteps([...list]);
    let taskCount = 0;
    update((d) => { const next = generatePlan(d, b, today); taskCount = next.tasks.length; return next; });
    set(0, "ok", `${taskCount} việc`);
    set(1, "ok", `${NEEDS.filter((n) => n.when(b)).length} hạng mục`);
    setEditing(false);
    if (online) await discover(b, list, setSteps, true);
  }

  async function refind() {
    if (!data.brief) return;
    await discover(data.brief, [], setSteps, false);
  }

  return (
    <div className="space-y-6">
      <section className="card-soft overflow-hidden">
        <div className="plan-hero flex flex-wrap items-center gap-4 px-5 py-6 sm:px-8 sm:py-8">
          <Logo size={44} />
          <div className="min-w-0 flex-1">
            <h1 className="font-display text-3xl font-semibold tracking-tight text-[#fff2d6] sm:text-4xl">Kế hoạch cưới trọn gói</h1>
            <p className="text-sm text-[#eedfca]">Trả lời vài câu, app tự lên lộ trình, tìm nhà cung cấp, ước tính chi phí và gợi ý ảnh mẫu.</p>
          </div>
          {!editing && data.brief && <div className="flex w-full gap-2 sm:w-auto">
            <Link className="btn-primary flex-1 justify-center sm:flex-none" href="/print" target="_blank"><FileDown size={15} /> Xuất PDF</Link>
            <button className="btn-ghost flex-1 justify-center sm:flex-none" disabled={busy} onClick={() => { setB(data.brief!); setEditing(true); }}><Pencil size={15} /> Sửa thông tin</button>
          </div>}
        </div>
        {data.profile && !data.brief && (
          <div className="border-b bg-amber-50 px-5 py-3 text-sm text-amber-900">
            Kế hoạch hiện tại được tạo bằng bản cũ nên chưa có bảng nhà cung cấp và giá. Kiểm tra thông tin bên dưới rồi bấm <b>Cập nhật kế hoạch</b>. Những gì bạn đã sửa vẫn được giữ.
          </div>
        )}
        {editing ? (
          <BriefForm b={b} setB={setB} online={online} setOnline={setOnline} problems={problems} busy={busy}
            hasPlan={!!data.profile} onRun={run} />
        ) : (
          <BriefSummary b={data.brief ?? b} />
        )}
        {steps && <Progress steps={steps} />}
      </section>
      {data.profile && data.brief && <PlanResult data={data} onRefind={refind} busy={busy} />}
    </div>
  );
}

/** Map search per city and photo search, side by side (different free services). */
async function discover(b: Brief, list: Step[], setSteps: (s: Step[]) => void, photos: boolean) {
  const cities: { country: "VN" | "JP"; city: string }[] = [];
  if (b.country !== "JP") cities.push({ country: "VN", city: b.cityVN.trim() });
  if (b.country !== "VN") cities.push({ country: "JP", city: b.cityJP.trim() });
  const base = list.length;
  cities.forEach((c) => list.push({ label: `Tìm nhà cung cấp quanh ${c.city}`, state: "wait" }));
  if (photos) list.push({ label: "Chọn 3–4 ảnh mẫu cho từng mục", state: "wait" });
  const set = (i: number, state: StepState, note?: string) => { list[i] = { ...list[i], state, note }; setSteps([...list]); };
  setSteps([...list]);
  const discovery: NonNullable<PlannerData["suggestions"]>["discovery"] = [];
  const vendorJobs = cities.map(async ({ country, city }, i) => {
    const idx = base + i;
    set(idx, "run");
    try {
      const { vendors } = await findVendors(b, country, city);
      if (vendors.length) update((d) => mergeVendors(d, vendors, country));
      set(idx, vendors.length ? "ok" : "fail", vendors.length ? `${vendors.length} nhà cung cấp` : "bản đồ chưa có dữ liệu");
      discovery.push({ city, at: new Date().toISOString(), status: vendors.length ? "ok" : "partial", note: `${vendors.length} gợi ý` });
    } catch (e) {
      set(idx, "fail", e instanceof Error ? e.message : "lỗi mạng");
      discovery.push({ city, at: new Date().toISOString(), status: "failed", note: "Không tải được bản đồ" });
    }
  });
  const photoJob = photos ? (async () => {
    const pIdx = list.length - 1;
    set(pIdx, "run");
    try {
      const found = await findPhotos(b);
      const n = Object.values(found).reduce((sum, x) => sum + x.length, 0);
      if (n) update((d) => ({ ...d, suggestions: { generatedAt: new Date().toISOString(), photos: found, picked: d.suggestions?.picked ?? {}, discovery: d.suggestions?.discovery ?? [] } }));
      set(pIdx, n ? "ok" : "fail", n ? `${n} ảnh` : "dịch vụ ảnh đang bận, bấm \"Gợi ý khác\" sau");
    } catch {
      set(pIdx, "fail", "Không tải được ảnh. Kế hoạch offline vẫn dùng được.");
    }
  })() : Promise.resolve();
  await Promise.all([...vendorJobs, photoJob]);
  update((d) => ({ ...d, suggestions: { generatedAt: d.suggestions?.generatedAt ?? new Date().toISOString(), photos: d.suggestions?.photos ?? {}, picked: d.suggestions?.picked ?? {}, discovery } }));
}

function mergeVendors(d: PlannerData, found: Vendor[], country: "VN" | "JP"): PlannerData {
  const keysOfCountry = new Set(NEEDS.filter((n) => n.country === country || (n.key === "travel" && country === "VN")).map((n) => n.key));
  const selected = new Set(d.budget.map((item) => item.vendorId).filter(Boolean));
  const kept = d.vendors.filter((v) => selected.has(v.id) || v.status !== "research" || !(v.auto && v.need && keysOfCountry.has(v.need)));
  const names = new Set(kept.map((v) => `${v.need}|${v.name}`));
  return { ...d, vendors: [...kept, ...found.filter((v) => !names.has(`${v.need}|${v.name}`))] };
}

// ------------------------------------------------------------------ form
function Seg<T extends string>({ value, options, onChange }: { value: T; options: { v: T; l: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-xl border bg-white/70 p-1">
      {options.map((o) => (
        <button key={o.v} type="button" onClick={() => onChange(o.v)}
          aria-pressed={value === o.v}
          className={`flex-1 whitespace-nowrap rounded-lg px-2 py-1.5 text-sm transition ${value === o.v ? "bg-primary text-primary-foreground shadow-sm" : "hover:bg-secondary"}`}>{o.l}</button>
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
  const toggle = (k: "priorities" | "ceremonies" | "views", v: string, max = 99) => setB((x) => {
    const cur = x[k] ?? [];
    const has = cur.includes(v);
    if (!has && cur.length >= max) return x;
    return { ...x, [k]: has ? cur.filter((y) => y !== v) : [...cur, v] };
  });
  const kinds = CEREMONY_KINDS.filter((c) => b.country === "both" || c.country === b.country);
  const total = b.guestsBride + b.guestsGroom;
  return (
    <div className="space-y-5 p-5">
      <div>
        <h2 className="font-display text-xl font-semibold">Tạo nhanh</h2>
        <p className="text-sm text-muted-foreground">Chọn thời gian, địa điểm và số khách. Các mục còn lại có thể chỉnh sau.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field label={b.dateFlexible ? "Tháng dự kiến" : "Ngày cưới"}>
          {b.dateFlexible
            ? <input type="month" className="input-soft" value={b.date.slice(0, 7)} onChange={(e) => set("date", e.target.value ? `${e.target.value}-15` : "")} />
            : <input type="date" className="input-soft" value={b.date} onChange={(e) => set("date", e.target.value)} />}
        </Field>
        <label className="flex items-end gap-2 pb-2 text-sm"><input type="checkbox" checked={b.dateFlexible} onChange={(e) => setB((x) => ({ ...x, dateFlexible: e.target.checked, date: e.target.checked && x.date ? x.date.slice(0, 7) + "-15" : x.date }))} /> Chưa chốt ngày, chỉ biết tháng</label>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Field label="Tổ chức ở">
          <Seg value={b.country} onChange={(v) => setB((x) => ({ ...x, country: v, currency: v === "JP" ? "JPY" : v === "VN" ? "VND" : x.currency,
            ceremonies: v === "JP" ? ["kyoshiki", "hiroen"] : v === "VN" ? ["an-hoi", "vu-quy", "thanh-hon", "tiec-vn"] : ["an-hoi", "vu-quy", "thanh-hon", "tiec-vn", "hiroen"] }))}
            options={[{ v: "VN", l: "Việt Nam" }, { v: "JP", l: "Nhật" }, { v: "both", l: "Cả hai" }]} />
        </Field>
        {b.country !== "JP" && <Field label="Thành phố ở Việt Nam"><input className="input-soft" value={b.cityVN} onChange={(e) => set("cityVN", e.target.value)} placeholder="VD: Hà Nội" /></Field>}
        {b.country !== "VN" && <Field label="Thành phố ở Nhật"><input className="input-soft" value={b.cityJP} onChange={(e) => set("cityJP", e.target.value)} placeholder="VD: Tokyo" /></Field>}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field label="Tổng số khách dự kiến"><NumberInput value={total} onChange={(n) => setB((x) => withGuestTotal(x, n))} /></Field>
        <Field label="Mức chi"><Seg value={b.tier} onChange={(v) => set("tier", v)} options={[{ v: "tight", l: "Tiết kiệm" }, { v: "mid", l: "Vừa" }, { v: "comfort", l: "Cao" }]} /></Field>
      </div>
      <p className="text-xs text-muted-foreground">Tạm tính {total} khách ({b.guestsBride} nhà gái, {b.guestsGroom} nhà trai), {b.budget ? "theo ngân sách đã nhập" : "theo mức giá tham khảo, chưa có báo giá"}. {b.dateFlexible && "Ngày 15 chỉ là mốc tạm để tính hạn chót, không phải ngày cưới đã chốt."}</p>
      <details className="rounded-xl border bg-white/70 p-4">
        <summary className="cursor-pointer font-medium">Tuỳ chỉnh thêm: tên, ngân sách, nghi lễ, phong cách</summary>
        <div className="mt-4 space-y-5">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Cô dâu (không bắt buộc)"><input className="input-soft" value={b.partnerA} onChange={(e) => set("partnerA", e.target.value)} placeholder="Tên cô dâu" /></Field>
          <Field label="Chú rể (không bắt buộc)"><input className="input-soft" value={b.partnerB} onChange={(e) => set("partnerB", e.target.value)} placeholder="Tên chú rể" /></Field>
        </div>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Field label="Khách nhà gái"><NumberInput value={b.guestsBride} onChange={(n) => set("guestsBride", n)} /></Field>
        <Field label="Khách nhà trai"><NumberInput value={b.guestsGroom} onChange={(n) => set("guestsGroom", n)} /></Field>
        <Field label="Khách phía Nhật"><NumberInput value={b.guestsFromJP} onChange={(n) => set("guestsFromJP", n)} /></Field>
        <Field label="Ngân sách tổng (không bắt buộc)"><NumberInput value={b.budget} onChange={(n) => set("budget", n)} placeholder="Theo giá thị trường" /></Field>
        <Field label="Tiền tệ">
          <Seg value={b.currency} onChange={(v) => set("currency", v as Currency)} options={[{ v: "VND", l: "VND" }, { v: "JPY", l: "JPY" }]} />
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

      <div>
        <div className="mb-2 text-xs font-medium text-muted-foreground">View tổ chức tiệc (chọn một hoặc nhiều)</div>
        <div className="flex flex-wrap gap-2">{VIEWS.map((v) => <Toggle key={v.key} on={(b.views ?? []).includes(v.key)} onClick={() => toggle("views", v.key)}>{v.label}</Toggle>)}</div>
      </div>

        </div>
      </details>
      <div className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-center">
        <label className="flex flex-1 items-start gap-2 text-xs text-muted-foreground">
          <input type="checkbox" className="mt-0.5" checked={online} onChange={(e) => setOnline(e.target.checked)} />
          <span>Tự tìm nhà cung cấp (OpenStreetMap) và ảnh mẫu (Openverse). Chỉ gửi tên thành phố và từ khoá phong cách, không gửi tên, ngày hay ngân sách.</span>
        </label>
        {problems.length > 0 && <span role="status" className="rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800">{problems[0]}</span>}
        <button className="btn-primary px-6 py-3 text-base" disabled={busy || problems.length > 0} onClick={onRun}>
          {busy ? <Loader2 size={18} className="animate-spin" /> : <Wand2 size={18} />} {hasPlan ? "Cập nhật kế hoạch" : "Tạo kế hoạch trọn gói"}
        </button>
      </div>
      {hasPlan && <p className="-mt-2 text-right text-xs text-muted-foreground">Mục bạn đã sửa hoặc đánh dấu sẽ được giữ nguyên.</p>}
    </div>
  );
}

function BriefSummary({ b }: { b: Brief }) {
  const style = STYLES.find((s) => s.key === b.style);
  const where = [b.country !== "JP" && b.cityVN, b.country !== "VN" && b.cityJP].filter(Boolean).join(" + ");
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-1 px-5 py-3 text-sm">
      <span className="font-medium">{b.partnerA || "Cô dâu"} & {b.partnerB || "Chú rể"}</span>
      <span>{b.dateFlexible ? `Tháng ${b.date.slice(5, 7)}/${b.date.slice(0, 4)}` : fmtDate(b.date)}</span>
      <span><MapPin size={13} className="mr-1 inline" />{where}</span>
      <span>{b.guestsBride + b.guestsGroom} khách{b.guestsFromJP ? ` (${b.guestsFromJP} từ Nhật)` : ""}</span>
      {b.budget > 0 && <span>{fmtMoney(b.budget, b.currency)}</span>}
      <span>{style?.label}</span>
      {(b.views ?? []).length > 0 && <span>{VIEWS.filter((v) => b.views!.includes(v.key)).map((v) => v.label).join(", ")}</span>}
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
function PlanResult({ data, onRefind, busy }: { data: PlannerData; onRefind: () => void; busy: boolean }) {
  const p = data.profile!, b = data.brief!;
  const today = todayIso(p.timezone);
  const cd = countdown(p.weddingDate, new Date(), p.timezone);
  const rows = useMemo(() => sortedItems(data, b.currency), [data, b.currency]);
  const t = planTotals(data, b.currency);
  const found = data.vendors.filter((v) => v.source === "osm").length;
  const next = data.tasks.filter((x) => x.status !== "done").sort((a, c) => a.dueDate.localeCompare(c.dueDate)).slice(0, 6);
  const over = b.budget > 0 && t.included > b.budget;

  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Tile label={b.dateFlexible ? "Còn lại (tạm tính)" : "Còn lại"} value={cd.past ? "Đã qua" : `${cd.days} ngày`} hint={b.dateFlexible ? "Chưa chốt ngày cưới" : fmtDate(p.weddingDate)} />
        <Tile label="Tổng các mục đã tick" value={fmtMoney(t.included, b.currency, true)}
          hint={t.excluded > 0 ? `Đã bỏ ra ${fmtMoney(t.excluded, b.currency, true)}` : `Khoảng ${fmtMoney(t.low, b.currency, true)} – ${fmtMoney(t.high, b.currency, true)}`} tone={over ? "warn" : "default"} />
        <Tile label="So với ngân sách" value={b.budget > 0 ? `${Math.round((100 * t.included) / b.budget)}%` : "Chưa đặt"}
          hint={b.budget > 0 ? (over ? `Vượt ${fmtMoney(t.included - b.budget, b.currency, true)}` : `Còn dư ${fmtMoney(b.budget - t.included, b.currency, true)}`) : "Theo giá thị trường"}
          tone={over ? "warn" : "good"} />
        <Tile label="Nhà cung cấp tìm được" value={String(found)} hint={found ? `cho ${rows.length} hạng mục` : "Bấm \"Tìm nhà cung cấp\""} />
      </div>

      <VendorTable data={data} rows={rows} today={today} onRefind={onRefind} busy={busy} />
      <PhotoIdeas data={data} />

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="card-soft p-5">
          <SectionHead title="Việc cần làm sớm nhất" href="/timeline" link="Toàn bộ lộ trình" />
          <button className="btn-ghost mb-2" onClick={() => {
            const url = URL.createObjectURL(new Blob([calendarForPlan(data)], { type: "text/calendar;charset=utf-8" }));
            const anchor = document.createElement("a"); anchor.href = url; anchor.download = "wedding-deadlines.ics"; anchor.click();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
          }}><FileDown size={15} /> Xuất lịch việc & thanh toán (.ics)</button>
          <p className="mb-2 text-xs text-muted-foreground">Nhập file vào lịch cá nhân. Không tự đồng bộ; các hạn dự kiến vẫn có thể thay đổi.</p>
          <ul className="divide-y">
            {next.map((x) => {
              const d = daysBetween(today, x.dueDate);
              return (
                <li key={x.id} className="flex items-start gap-3 py-2.5">
                  <input type="checkbox" className="mt-1" checked={x.status === "done"} onChange={() => patch("tasks", x.id, { status: "done" })} aria-label={`Xong: ${x.title}`} />
                  <div className="min-w-0 flex-1"><div className="text-sm font-medium">{x.title}</div><div className="line-clamp-2 text-xs text-muted-foreground">{x.detail}</div></div>
                  <Chip tone={d < 0 ? "bad" : d <= 14 ? "warn" : "default"}>{d < 0 ? `trễ ${-d} ngày` : d === 0 ? "hôm nay" : fmtDate(x.dueDate)}</Chip>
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
const SEG_TONE = { high: "gold", mid: "default", low: "good" } as const;

function VendorTable({ data, rows, today, onRefind, busy }: { data: PlannerData; rows: BudgetItem[]; today: string; onRefind: () => void; busy: boolean }) {
  const [open, setOpen] = useState<string | null>(null);
  const b = data.brief!, p = data.profile!;
  const allOn = rows.every((r) => r.included !== false);
  return (
    <section className="card-soft overflow-hidden">
      <div className="flex flex-wrap items-end justify-between gap-3 px-5 pt-5">
        <div className="min-w-0">
          <h2 className="font-display text-xl font-semibold">Hạng mục, nhà cung cấp & giá</h2>
          <p className="text-xs text-muted-foreground">Bỏ tick để loại một mục khỏi tổng tiền. Bấm vào dòng để xem tối đa 10 phương án (giá cao → thấp) và chọn bên làm.</p>
        </div>
        <div className="flex gap-2">
          <button className="btn-ghost" disabled={busy} onClick={onRefind}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />} Tìm nhà cung cấp</button>
          <Link href="/budget" className="btn-ghost">Ngân sách chi tiết</Link>
        </div>
      </div>
      <div className="mt-3">
        <table className="w-full text-sm">
          <thead className="hidden bg-secondary/50 text-left text-xs text-muted-foreground md:table-header-group">
            <tr>
              <th className="w-10 py-2 pl-5"><input type="checkbox" aria-label="Chọn tất cả" checked={allOn}
                onChange={() => rows.forEach((r) => patch("budget", r.id, { included: !allOn }))} /></th>
              <th className="px-3 py-2 font-medium">Hạng mục</th><th className="px-3 py-2 font-medium">Bên làm</th>
              <th className="px-3 py-2 text-right font-medium">Số tiền</th><th className="px-3 py-2 font-medium">Đặt trước</th><th className="w-8" />
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const need = NEEDS.find((n) => n.key === row.need);
              const isOpen = open === row.id;
              return (
                <RowGroup key={row.id} row={row} need={need} vendors={data.vendors} deadline={need ? needDeadline(need, p.weddingDate, today) : ""}
                  today={today} isOpen={isOpen} onToggle={() => setOpen(isOpen ? null : row.id)} brief={b} />
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function RowGroup({ row, need, vendors, deadline, today, isOpen, onToggle, brief }: {
  row: BudgetItem; need?: Need; vendors: Vendor[]; deadline: string; today: string; isOpen: boolean; onToggle: () => void; brief: Brief;
}) {
  const city = need?.country === "JP" ? brief.cityJP : brief.cityVN;
  const days = deadline ? daysBetween(today, deadline) : 0;
  const venue = isVenueNeed(row.need);
  const [view, setView] = useState<string>("all");
  const pool = vendors.filter((v) => v.need === row.need);
  const viewCounts = VIEWS.map((v) => ({ v, n: pool.filter((x) => x.views?.includes(v.key)).length })).filter((x) => x.n > 0 || brief.views?.includes(x.v.key));
  const options = optionsFor(view === "all" ? pool : pool.filter((x) => x.views?.includes(view)), row.need);
  const chosen = vendors.find((v) => v.id === row.vendorId);
  const { amount, basis } = itemAmount(row, vendors);
  const on = row.included !== false;
  const BASIS = { contract: "hợp đồng", menu: "theo thực đơn", vendor: chosen && chosen.quote > 0 ? "báo giá" : "ước tính bên đã chọn", estimate: "bình quân thị trường" };
  return (
    <>
      <tr onClick={onToggle} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onToggle(); } }}
        tabIndex={0} role="button" aria-expanded={isOpen}
        className={`grid cursor-pointer grid-cols-[auto_1fr_auto] items-start gap-x-3 border-t px-5 py-3 transition hover:bg-secondary/40 md:table-row md:px-0 md:py-0 ${isOpen ? "bg-secondary/50" : ""} ${on ? "" : "opacity-50"}`}>
        <td className="pt-0.5 md:py-3 md:pl-5" onClick={(e) => e.stopPropagation()}>
          <input type="checkbox" checked={on} aria-label={`Tính ${row.name} vào tổng`} onChange={() => patch("budget", row.id, { included: !on })} />
        </td>
        <td className="md:px-3 md:py-3">
          <div className={`font-medium ${on ? "" : "line-through"}`}>{row.name}</div>
          <div className="text-xs text-muted-foreground">{need?.who ?? row.category}</div>
        </td>
        <td className="col-span-2 col-start-2 row-start-2 mt-1 text-xs md:col-span-1 md:col-start-auto md:row-start-auto md:mt-0 md:px-3 md:py-3 md:text-sm">
          {chosen ? <span className="font-medium text-emerald-700"><Check size={13} className="mr-1 inline" />{chosen.name}</span>
            : pool.length ? <span className="text-muted-foreground">Chưa chọn · <span className="text-foreground">{Math.min(10, pool.length)} phương án</span></span>
              : <span className="text-muted-foreground">Chưa có gợi ý · tìm trên Maps</span>}
        </td>
        <td className="text-right md:px-3 md:py-3">
          <div className="font-semibold tabular-nums">{fmtMoney(amount, row.currency, true)}</div>
          <div className="text-xs text-muted-foreground">{BASIS[basis]}</div>
        </td>
        <td className="hidden md:table-cell md:px-3 md:py-3">{deadline && <Chip tone={days <= 0 ? "bad" : days <= 30 ? "warn" : "default"}>{days <= 0 ? "Ngay bây giờ" : fmtDate(deadline)}</Chip>}</td>
        <td className="hidden pr-4 md:table-cell"><ChevronDown size={16} className={`transition ${isOpen ? "rotate-180" : ""}`} /></td>
      </tr>
      {isOpen && (
        <tr className="block border-t bg-secondary/25 md:table-row">
          <td colSpan={6} className="block px-4 py-4 md:table-cell md:px-5">
            <div className="grid gap-5 xl:grid-cols-[1.7fr_1fr]">
              <div>
                <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{options.length} phương án gần {city} · giá cao → thấp</div>
                  {row.low !== undefined && <div className="text-xs text-muted-foreground">Thị trường: {fmtMoney(row.low, row.currency, true)} – {fmtMoney(row.high ?? row.low, row.currency, true)}</div>}
                </div>
                {venue && viewCounts.length > 0 && (
                  <div className="mb-2 flex flex-wrap gap-1.5">
                    <ViewChip on={view === "all"} onClick={() => setView("all")}>Tất cả ({pool.length})</ViewChip>
                    {viewCounts.map(({ v, n }) => (
                      <ViewChip key={v.key} on={view === v.key} onClick={() => setView(v.key)} hint={brief.views?.includes(v.key)}>{v.label} ({n})</ViewChip>
                    ))}
                  </div>
                )}
                {venue && view !== "all" && options.length === 0 && (
                  <p className="mb-2 rounded-lg bg-amber-50 p-2 text-xs text-amber-900">Chưa tìm thấy địa điểm &quot;{VIEWS.find((v) => v.key === view)?.label}&quot; quanh {city}. Thử tìm trên Google Maps, hoặc cân nhắc thành phố khác (ví dụ ven biển cho view biển).</p>
                )}
                {options.length === 0 && view === "all" ? (
                  <p className="text-sm text-muted-foreground">Bản đồ mở chưa có dữ liệu cho mục này. Bấm &quot;Tìm nhà cung cấp&quot; ở trên, hoặc tìm trên Google Maps.</p>
                ) : options.length > 0 && (
                  <ol className="divide-y overflow-hidden rounded-xl border bg-white/90">
                    {options.map((v, i) => <OptionRow key={v.id} v={v} rank={i + 1} chosen={chosen?.id === v.id} row={row} city={city} />)}
                  </ol>
                )}
                {need && (
                  <a className="btn-ghost mt-2 w-full sm:w-auto" href={mapsSearchUrl(view !== "all" && venue ? `${need.search} ${VIEWS.find((v) => v.key === view)?.label}` : need.search, city)} target="_blank" rel="noopener noreferrer">
                    <Search size={14} /> Tìm thêm trên Google Maps <ExternalLink size={12} />
                  </a>
                )}
              </div>
              <div className="space-y-3">
                {need && (
                  <div>
                    <div className="mb-1 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Khi gọi, nên hỏi</div>
                    <ul className="list-disc space-y-1 pl-4 text-sm">{need.ask.map((q) => <li key={q}>{q}</li>)}</ul>
                  </div>
                )}
                {!venue && (
                  <div className="grid grid-cols-2 gap-2">
                    <Field label={`Dự tính nếu chưa chọn (${row.currency})`}><NumberInput value={row.estimate} onChange={(n) => patch("budget", row.id, { estimate: n })} /></Field>
                    <Field label="Đã ký hợp đồng"><NumberInput value={row.contract} onChange={(n) => patch("budget", row.id, { contract: n })} placeholder="Chưa" /></Field>
                  </div>
                )}
                <p className="text-xs leading-relaxed text-muted-foreground">Giá từng nhà cung cấp là <b>ước tính theo phân khúc</b> (hạng sao, thương hiệu, vị trí, view), chưa phải báo giá. Sao vàng là hạng sao chính thức (khách sạn); đánh giá của khách xem qua link Google Maps.</p>
              </div>
            </div>
            {venue && row.menu && need && <MenuPanel row={row} country={need.country} />}
          </td>
        </tr>
      )}
    </>
  );
}

function ViewChip({ on, onClick, children, hint }: { on: boolean; onClick: () => void; children: React.ReactNode; hint?: boolean }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={on}
      className={`rounded-full border px-2.5 py-1 text-xs transition ${on ? "border-primary bg-primary text-primary-foreground" : hint ? "border-primary/50 bg-primary/5 text-primary" : "bg-white hover:border-primary/40"}`}>{children}</button>
  );
}

function Stars({ value, onChange, size = 14, label }: { value: number; onChange?: (n: number) => void; size?: number; label: string }) {
  return (
    <span className="inline-flex items-center" role={onChange ? "radiogroup" : "img"} aria-label={`${label}: ${value}/5`}>
      {[1, 2, 3, 4, 5].map((n) => onChange ? (
        <button key={n} type="button" role="radio" aria-checked={value === n} aria-label={`${n} sao`} onClick={() => onChange(value === n ? 0 : n)} className="p-0.5">
          <Star size={size} className={n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"} />
        </button>
      ) : <Star key={n} size={size} className={n <= value ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30"} />)}
    </span>
  );
}

function OptionRow({ v, rank, chosen, row, city }: { v: Vendor; rank: number; chosen: boolean; row: BudgetItem; city: string }) {
  const choose = () => {
    patch("budget", row.id, { vendorId: chosen ? null : v.id });
    patch("vendors", v.id, { status: chosen ? "research" : "contacted" });
    // Picking a venue suggests the matching course (a 5★ hotel → its top course).
    if (!chosen && row.menu && v.segment) {
      const list = COURSES.filter((c) => c.country === (row.currency === "JPY" ? "JP" : "VN"));
      const idx = v.segment === "low" ? 0 : v.segment === "mid" ? 1 : (v.stars ?? 0) >= 5 ? list.length - 1 : list.length - 2;
      const c = list[idx];
      const menu = { ...row.menu, courseId: c.id, coursePrice: c.price };
      patch("budget", row.id, { menu, estimate: menuTotals(menu).total });
    }
  };
  const price = vendorPrice(v);
  const reviews = mapsSearchUrl(`${v.name} ${v.address ?? ""}`.trim(), city);
  return (
    <li className={`grid grid-cols-[auto_1fr_auto] items-start gap-x-3 gap-y-1 p-3 ${chosen ? "bg-emerald-50" : ""}`}>
      <span className={`mt-0.5 grid h-6 w-6 place-items-center rounded-full text-xs font-semibold ${chosen ? "bg-emerald-600 text-white" : "bg-muted text-muted-foreground"}`}>{chosen ? <Check size={13} /> : rank}</span>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-medium">{v.name}</span>
          {v.stars ? <span className="inline-flex items-center gap-1 text-xs text-amber-700"><Stars value={Math.min(5, v.stars)} size={12} label="Hạng sao" /> {v.stars}★</span> : null}
          {v.segment && <Chip tone={SEG_TONE[v.segment]}>{SEGMENT_LABEL[v.segment]}</Chip>}
          {v.views?.map((k) => <Chip key={k} tone="primary">{VIEWS.find((x) => x.key === k)?.label}</Chip>)}
        </div>
        <div className="text-xs text-muted-foreground">{[v.address, v.distanceKm !== undefined ? `${v.distanceKm} km` : "", v.why].filter(Boolean).join(" · ")}</div>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          {v.phone && <a className="text-primary hover:underline" href={`tel:${v.phone.replace(/[^\d+]/g, "")}`}><Phone size={12} className="mr-1 inline" />{v.phone}</a>}
          {v.website && <a className="text-primary hover:underline" href={v.website.startsWith("http") ? v.website : `https://${v.website}`} target="_blank" rel="noopener noreferrer"><Globe size={12} className="mr-1 inline" />Website</a>}
          <a className="text-primary hover:underline" href={reviews} target="_blank" rel="noopener noreferrer"><Star size={12} className="mr-1 inline" />Đánh giá Google</a>
          {v.mapUrl && <a className="text-primary hover:underline" href={v.mapUrl} target="_blank" rel="noopener noreferrer"><MapPin size={12} className="mr-1 inline" />Bản đồ</a>}
        </div>
      </div>
      <div className="flex flex-col items-end gap-1.5">
        <div className="text-right">
          <div className="font-semibold tabular-nums">{price ? fmtMoney(price, v.currency, true) : "—"}</div>
          <div className="text-xs text-muted-foreground">{v.quote > 0 ? "báo giá" : "ước tính"}</div>
        </div>
        <button className={chosen ? "btn-primary px-3 py-1 text-xs" : "btn-ghost px-3 py-1 text-xs"} onClick={choose}>{chosen ? "Đã chọn" : "Chọn"}</button>
      </div>
      <div className="col-start-2 col-end-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <span className="flex items-center gap-1">Bạn chấm <Stars value={v.rating} onChange={(n) => patch("vendors", v.id, { rating: n })} label="Đánh giá của bạn" /></span>
        <label className="flex items-center gap-2">Báo giá thật
          <NumberInput className="input-soft h-7 max-w-[150px] py-0 text-xs" value={v.quote} onChange={(n) => patch("vendors", v.id, { quote: n })} placeholder="chưa có" />
        </label>
      </div>
    </li>
  );
}

function MenuPanel({ row, country }: { row: BudgetItem; country: "VN" | "JP" }) {
  const m = row.menu!;
  const courses = COURSES.filter((c) => c.country === country);
  const t = menuTotals(m);
  const cur = row.currency;
  const save = (menu: MenuChoice) => patch("budget", row.id, { menu, estimate: menuTotals(menu).total });
  const setDrink = (id: string, f: Partial<MenuDrink>) => save({ ...m, drinks: m.drinks.map((d) => (d.id === id ? { ...d, ...f } : d)) });
  const unitLabel = country === "VN" ? "bàn (10 người)" : "khách";
  return (
    <div className="mt-5 rounded-2xl border bg-white/90 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-lg font-semibold">Thực đơn & đồ uống</h3>
          <p className="text-xs text-muted-foreground">Set món và giá tham khảo thị trường; khi có thực đơn thật của nhà hàng, sửa giá ngay tại đây.</p>
        </div>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={m.enabled} onChange={(e) => save({ ...m, enabled: e.target.checked })} /> Tính tiền theo thực đơn</label>
      </div>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {courses.map((c) => {
          const on = m.courseId === c.id;
          return (
            <button key={c.id} type="button" onClick={() => save({ ...m, courseId: c.id, coursePrice: c.price })} aria-pressed={on}
              className={`rounded-xl border p-3 text-left transition ${on ? "border-primary bg-primary/5 ring-2 ring-primary/20" : "hover:border-primary/40"}`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-medium">{c.label}</span>
                <span className="text-sm font-semibold tabular-nums">{fmtMoney(on ? m.coursePrice : c.price, cur)}</span>
              </div>
              <div className="text-xs text-muted-foreground">/ {c.per === "table" ? "bàn 10 người" : "khách"}</div>
              <ul className="mt-2 space-y-0.5 text-xs text-muted-foreground">{c.dishes.map((d) => <li key={d}>· {d}</li>)}</ul>
            </button>
          );
        })}
      </div>
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        <Field label={`Giá set đã chọn (${cur} / ${country === "VN" ? "bàn" : "khách"})`}><NumberInput value={m.coursePrice} onChange={(n) => save({ ...m, coursePrice: n })} /></Field>
        <Field label={`Số ${unitLabel}`}><NumberInput value={m.units} onChange={(n) => save({ ...m, units: n })} /></Field>
        <Field label="Phí phục vụ + thuế (%)"><NumberInput value={m.servicePct} onChange={(n) => save({ ...m, servicePct: n })} /></Field>
      </div>
      <div className="mt-4 overflow-x-auto">
        <table className="w-full min-w-[520px] text-sm">
          <thead className="text-left text-xs text-muted-foreground"><tr><th className="py-1.5 font-medium">Đồ uống</th><th className="py-1.5 font-medium">Đơn giá</th><th className="py-1.5 font-medium">Số lượng</th><th className="py-1.5 text-right font-medium">Thành tiền</th></tr></thead>
          <tbody>
            {m.drinks.map((d) => (
              <tr key={d.id} className={`border-t ${d.qty ? "" : "text-muted-foreground"}`}>
                <td className="py-1.5 pr-2">{d.label}</td>
                <td className="py-1.5 pr-2"><NumberInput className="input-soft h-8 w-28 py-0 text-sm" value={d.price} onChange={(n) => setDrink(d.id, { price: n })} /></td>
                <td className="py-1.5 pr-2"><span className="flex items-center gap-1"><NumberInput className="input-soft h-8 w-20 py-0 text-sm" value={d.qty} onChange={(n) => setDrink(d.id, { qty: n })} /> <span className="text-xs">{d.unit}</span></span></td>
                <td className="py-1.5 text-right tabular-nums">{fmtMoney(d.price * d.qty, cur)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-1 border-t pt-3 text-sm sm:max-w-md sm:justify-self-end">
        <dt className="text-muted-foreground">Món ăn ({m.units} {unitLabel})</dt><dd className="text-right tabular-nums">{fmtMoney(t.food, cur)}</dd>
        <dt className="text-muted-foreground">Đồ uống</dt><dd className="text-right tabular-nums">{fmtMoney(t.drinks, cur)}</dd>
        <dt className="text-muted-foreground">Phí phục vụ + thuế ({m.servicePct}%)</dt><dd className="text-right tabular-nums">{fmtMoney(t.fee, cur)}</dd>
        <dt className="font-semibold">Tổng tiệc</dt><dd className="text-right font-semibold tabular-nums">{fmtMoney(t.total, cur)}</dd>
      </dl>
      <p className="mt-2 text-xs text-muted-foreground">{country === "VN" ? "Mức tiêu thụ mặc định: ~18 lon bia, 8 lon nước ngọt, 10 chai nước/bàn. Nhiều nhà hàng cho mang đồ uống ngoài (có thể tính phí mở chai): hỏi trước để tiết kiệm." : "飲み放題 tính theo đầu khách, thường 2,5–3 giờ. Trẻ em/khách không uống có thể chọn gói nước ngọt."}</p>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:max-w-sm"><Field label="Đã ký hợp đồng (thay toàn bộ)"><NumberInput value={row.contract} onChange={(n) => patch("budget", row.id, { contract: n })} placeholder="Chưa" /></Field></div>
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
                          <figcaption className="mt-1 truncate text-xs text-muted-foreground">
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
          <p className="text-xs text-muted-foreground">Ảnh từ Openverse (giấy phép Creative Commons), chỉ dùng làm cảm hứng; ghi nguồn khi chia sẻ.</p>
        </div>
      )}
    </section>
  );
}
