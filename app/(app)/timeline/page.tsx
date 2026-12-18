"use client";
import { useMemo, useState } from "react";
import { CheckCircle2, Circle, Flag, Link2, Plus, Timer } from "lucide-react";
import { Bar, Card, Chip, ConfirmButton, Field, NumberInput, PageHeader } from "@/components/planner/ui";
import { criticalPath, daysBetween, fmtDate, hasCycle, timelineStats, todayIso, uid } from "@/lib/planner/logic";
import { patch, remove, update, upsert, usePlanner } from "@/lib/planner/store";
import { PHASES, TASK_CATEGORIES } from "@/lib/planner/templates";
import type { TaskStatus, TimelineTask } from "@/lib/planner/types";

const STATUS: Record<TaskStatus, { label: string; tone: "default" | "warn" | "good" }> = {
  todo: { label: "Chưa làm", tone: "default" }, doing: { label: "Đang làm", tone: "warn" }, done: { label: "Xong", tone: "good" },
};

export default function TimelinePage() {
  const d = usePlanner();
  const tz = d.profile?.timezone ?? "Asia/Tokyo";
  const today = todayIso(tz);
  const [view, setView] = useState<"phase" | "gantt">("phase");
  const [filter, setFilter] = useState({ status: "open", category: "", owner: "" });
  const [openId, setOpenId] = useState<string | null>(null);
  const stats = timelineStats(d.tasks, today);
  const crit = useMemo(() => new Set(criticalPath(d.tasks)), [d.tasks]);
  const owners = [...new Set(d.tasks.map((t) => t.owner).filter(Boolean))];
  const shown = d.tasks.filter((t) =>
    (filter.status === "all" || (filter.status === "open" ? t.status !== "done" : t.status === filter.status)) &&
    (!filter.category || t.category === filter.category) && (!filter.owner || t.owner === filter.owner));

  function add(phase: string) {
    const ph = PHASES.find((p) => p.key === phase)!;
    const t: TimelineTask = { id: uid(), title: "Việc mới", detail: "", phase, category: "Kế hoạch", status: "todo", owner: "",
      notes: "", milestone: false, durationDays: 3, dependsOn: [],
      dueDate: d.profile ? new Date(Date.parse(d.profile.weddingDate) - ph.daysBefore * 86400000).toISOString().slice(0, 10) : today };
    upsert("tasks", t); setOpenId(t.id);
  }

  return (
    <div>
      <PageHeader eyebrow="Kế hoạch" title="Master Timeline" desc="Checklist theo mốc thời gian, hạn chót, cột mốc và đường găng. Việc trên đường găng (viền vàng) trễ sẽ đẩy lùi cả kế hoạch."
        actions={<>
          <div className="flex rounded-xl border bg-white p-0.5 text-sm">{(["phase", "gantt"] as const).map((v) => (
            <button key={v} onClick={() => setView(v)} className={`rounded-lg px-3 py-1.5 ${view === v ? "bg-primary text-primary-foreground" : ""}`}>{v === "phase" ? "Theo giai đoạn" : "Biểu đồ thời gian"}</button>))}</div>
          <button className="btn-primary" onClick={() => add("2m")}><Plus size={16} /> Thêm việc</button></>} />

      <div className="mb-5 grid gap-3 sm:grid-cols-4">
        <div className="card-soft p-4 sm:col-span-2"><div className="mb-1 flex justify-between text-sm"><span>Hoàn thành</span><b>{stats.percent}%</b></div><Bar value={stats.percent} />
          <div className="mt-2 text-xs text-muted-foreground">{stats.done}/{stats.total} việc · {stats.overdue.length} quá hạn · {crit.size} việc trên đường găng</div></div>
        <select aria-label="Lọc theo trạng thái" className="input-soft self-center" value={filter.status} onChange={(e) => setFilter({ ...filter, status: e.target.value })}>
          <option value="open">Chưa xong</option><option value="all">Tất cả</option><option value="todo">Chưa làm</option><option value="doing">Đang làm</option><option value="done">Đã xong</option></select>
        <select aria-label="Lọc theo hạng mục" className="input-soft self-center" value={filter.category} onChange={(e) => setFilter({ ...filter, category: e.target.value })}>
          <option value="">Mọi hạng mục</option>{TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
        {owners.length > 0 && <select aria-label="Lọc theo người phụ trách" className="input-soft" value={filter.owner} onChange={(e) => setFilter({ ...filter, owner: e.target.value })}>
          <option value="">Mọi người phụ trách</option>{owners.map((o) => <option key={o}>{o}</option>)}</select>}
      </div>

      {view === "gantt" ? <Gantt tasks={shown} crit={crit} today={today} wedding={d.profile?.weddingDate ?? today} /> : (
        <div className="relative space-y-6 before:absolute before:bottom-0 before:left-[15px] before:top-2 before:w-px before:bg-border">
          {PHASES.map((ph) => {
            const items = shown.filter((t) => t.phase === ph.key).sort((a, b) => a.dueDate.localeCompare(b.dueDate));
            const all = d.tasks.filter((t) => t.phase === ph.key);
            if (!all.length && ph.key !== "2m") return null;
            const done = all.filter((t) => t.status === "done").length;
            return (
              <section key={ph.key} className="relative pl-10">
                <span className={`absolute left-[7px] top-1.5 h-[17px] w-[17px] rounded-full border-4 border-background ${done === all.length && all.length ? "bg-emerald-600" : "bg-primary"}`} />
                <div className="mb-2 flex items-center gap-3"><h2 className="font-display text-xl font-semibold">{ph.label}</h2>
                  <span className="text-xs text-muted-foreground">{done}/{all.length}</span>
                  <button onClick={() => add(ph.key)} className="ml-auto rounded-lg px-2 py-1 text-xs text-primary hover:bg-primary/5">+ thêm</button></div>
                <div className="space-y-2">
                  {items.map((t) => <TaskRow key={t.id} t={t} all={d.tasks} today={today} critical={crit.has(t.id)} open={openId === t.id} onToggle={() => setOpenId(openId === t.id ? null : t.id)} />)}
                  {!items.length && <p className="text-xs text-muted-foreground">Không có việc phù hợp bộ lọc.</p>}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}

function TaskRow({ t, all, today, critical, open, onToggle }: { t: TimelineTask; all: TimelineTask[]; today: string; critical: boolean; open: boolean; onToggle: () => void }) {
  const late = t.status !== "done" && t.dueDate < today;
  const dd = daysBetween(today, t.dueDate);
  const blockers = t.dependsOn.map((id) => all.find((x) => x.id === id)).filter((x): x is TimelineTask => !!x && x.status !== "done");
  const nextStatus: Record<TaskStatus, TaskStatus> = { todo: "doing", doing: "done", done: "todo" };
  return (
    <div className={`card-soft overflow-hidden ${critical ? "ring-1 ring-accent" : ""}`}>
      <div className="flex items-center gap-3 p-3">
        <button aria-label="Đổi trạng thái" onClick={() => patch("tasks", t.id, { status: nextStatus[t.status] })} className="shrink-0">
          {t.status === "done" ? <CheckCircle2 className="text-emerald-600" /> : t.status === "doing" ? <Timer className="text-amber-600" /> : <Circle className="text-muted-foreground" />}
        </button>
        <button onClick={onToggle} className="min-w-0 flex-1 text-left">
          <div className={`truncate text-sm font-medium ${t.status === "done" ? "text-muted-foreground line-through" : ""}`}>
            {t.milestone && <Flag size={13} className="mr-1 inline text-accent" />}{t.title}</div>
          <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <span>{t.category}</span>{t.owner && <span>· {t.owner}</span>}
            {blockers.length > 0 && <span className="flex items-center gap-0.5 text-amber-700"><Link2 size={11} /> chờ {blockers.length} việc</span>}
            {critical && <Chip tone="gold">đường găng</Chip>}
          </div>
        </button>
        <div className="shrink-0 text-right text-xs">
          <div className={late ? "font-semibold text-red-700" : ""}>{fmtDate(t.dueDate)}</div>
          <div className="text-muted-foreground">{t.status === "done" ? STATUS.done.label : late ? `trễ ${-dd} ngày` : `còn ${dd} ngày`}</div>
        </div>
      </div>
      {open && <TaskEditor t={t} all={all} />}
    </div>
  );
}

function TaskEditor({ t, all }: { t: TimelineTask; all: TimelineTask[] }) {
  const set = (f: Partial<TimelineTask>) => patch("tasks", t.id, f);
  const [err, setErr] = useState("");
  function toggleDep(id: string, on: boolean) {
    const dependsOn = on ? [...t.dependsOn, id] : t.dependsOn.filter((x) => x !== id);
    if (on && hasCycle(all.map((x) => (x.id === t.id ? { ...x, dependsOn } : x)))) { setErr("Không thể: sẽ tạo vòng phụ thuộc."); return; }
    setErr(""); set({ dependsOn });
  }
  return (
    <div className="grid grid-cols-1 gap-3 border-t bg-secondary/40 p-4 sm:grid-cols-2">
      <Field label="Tên việc" className="sm:col-span-2"><input className="input-soft" value={t.title} onChange={(e) => set({ title: e.target.value })} /></Field>
      <Field label="Hướng dẫn / chi tiết" className="sm:col-span-2"><textarea className="input-soft min-h-[70px]" value={t.detail} onChange={(e) => set({ detail: e.target.value })} /></Field>
      <Field label="Hạn chót"><input type="date" className="input-soft" value={t.dueDate} onChange={(e) => set({ dueDate: e.target.value })} /></Field>
      <Field label="Người phụ trách"><input className="input-soft" value={t.owner} onChange={(e) => set({ owner: e.target.value })} placeholder="Cô dâu / Chú rể / Mẹ…" /></Field>
      <Field label="Giai đoạn"><select className="input-soft" value={t.phase} onChange={(e) => set({ phase: e.target.value })}>{PHASES.map((p) => <option key={p.key} value={p.key}>{p.label}</option>)}</select></Field>
      <Field label="Hạng mục"><select className="input-soft" value={t.category} onChange={(e) => set({ category: e.target.value })}>{TASK_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
      <Field label="Thời lượng (ngày)"><NumberInput value={t.durationDays} onChange={(n) => set({ durationDays: Math.max(1, n) })} /></Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={t.milestone} onChange={(e) => set({ milestone: e.target.checked })} /> Cột mốc quan trọng</label>
      <Field label="Phải xong trước (phụ thuộc)" className="sm:col-span-2">
        <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-xl border bg-white p-2">
          {all.filter((x) => x.id !== t.id).map((x) => (
            <label key={x.id} className={`cursor-pointer rounded-lg border px-2 py-1 text-xs ${t.dependsOn.includes(x.id) ? "border-primary bg-primary/10" : ""}`}>
              <input type="checkbox" className="hidden" checked={t.dependsOn.includes(x.id)} onChange={(e) => toggleDep(x.id, e.target.checked)} />{x.title}</label>))}
        </div>
        {err && <span className="text-xs text-red-700">{err}</span>}
      </Field>
      <Field label="Ghi chú" className="sm:col-span-2"><textarea className="input-soft" value={t.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
      <div className="flex justify-end sm:col-span-2"><ConfirmButton onConfirm={() => { remove("tasks", t.id); update((d) => ({ ...d, tasks: d.tasks.map((x) => ({ ...x, dependsOn: x.dependsOn.filter((y) => y !== t.id) })) })); }}>Xoá việc này</ConfirmButton></div>
    </div>
  );
}

function Gantt({ tasks, crit, today, wedding }: { tasks: TimelineTask[]; crit: Set<string>; today: string; wedding: string }) {
  const sorted = [...tasks].sort((a, b) => a.dueDate.localeCompare(b.dueDate));
  if (!sorted.length) return <Card><p className="text-sm text-muted-foreground">Không có việc.</p></Card>;
  const starts = sorted.map((t) => daysBetween(today, t.dueDate) - t.durationDays);
  const min = Math.min(0, ...starts), max = Math.max(daysBetween(today, wedding) + 10, ...sorted.map((t) => daysBetween(today, t.dueDate)));
  const span = Math.max(1, max - min), pos = (x: number) => `${((x - min) / span) * 100}%`;
  return (
    <Card>
      <div className="relative mb-2 ml-[38%] h-5 text-xs text-muted-foreground">
        <span className="absolute -translate-x-1/2" style={{ left: pos(0) }}>Hôm nay</span>
        <span className="absolute -translate-x-1/2 font-semibold text-primary" style={{ left: pos(daysBetween(today, wedding)) }}>💍 Cưới</span>
      </div>
      <div className="space-y-1.5">
        {sorted.map((t) => { const end = daysBetween(today, t.dueDate), start = end - t.durationDays; return (
          <div key={t.id} className="flex items-center gap-2 text-xs">
            <div className="w-[38%] truncate">{t.milestone && "◆ "}{t.title}</div>
            <div className="relative h-5 flex-1 rounded bg-muted/60">
              <div className="absolute inset-y-0 w-px bg-primary/40" style={{ left: pos(0) }} />
              <div title={`${fmtDate(t.dueDate)} · ${t.durationDays} ngày`} className={`absolute inset-y-1 rounded ${t.status === "done" ? "bg-emerald-500/70" : end < 0 ? "bg-red-500/80" : crit.has(t.id) ? "bg-accent" : "bg-primary/70"}`}
                style={{ left: pos(start), width: `max(4px, ${(t.durationDays / span) * 100}%)` }} />
            </div>
          </div>
        ); })}
      </div>
      <div className="mt-3 flex flex-wrap gap-3 text-xs text-muted-foreground"><span>■ <span className="text-accent">đường găng</span></span><span>■ <span className="text-red-600">quá hạn</span></span><span>■ <span className="text-emerald-600">xong</span></span></div>
    </Card>
  );
}
