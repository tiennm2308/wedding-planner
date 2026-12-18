"use client";
import { useState } from "react";
import { AlertTriangle, Clock, MapPin, Plus, Printer, Trash2, User } from "lucide-react";
import { Card, Chip, Empty, PageHeader } from "@/components/planner/ui";
import { uid } from "@/lib/planner/logic";
import { update, usePlanner } from "@/lib/planner/store";
import { DAY_TEMPLATES } from "@/lib/planner/templates";
import type { DayItem } from "@/lib/planner/types";

const toMin = (t: string) => { const [h, m] = t.split(":").map(Number); return h * 60 + (m || 0); };

export default function WeddingDayPage() {
  const d = usePlanner();
  const cers = d.profile!.ceremonies;
  const [cid, setCid] = useState(cers.find((c) => c.kind === "tiec-vn" || c.kind === "hiroen")?.id ?? cers[0]?.id ?? "main");
  const [person, setPerson] = useState("");
  const items = d.day.filter((x) => x.ceremonyId === cid).sort((a, b) => a.start.localeCompare(b.start));
  const people = [...new Set(d.day.map((x) => x.owner).filter(Boolean))];
  const overlaps = new Set<string>();
  items.forEach((a, i) => items.slice(i + 1).forEach((b) => { if (a.location && a.location === b.location && toMin(b.start) < toMin(a.end) && a.end) { overlaps.add(a.id); overlaps.add(b.id); } }));
  const set = (id: string, f: Partial<DayItem>) => update((x) => ({ ...x, day: x.day.map((y) => (y.id === id ? { ...y, ...f } : y)) }));
  const load = (key: string) => update((x) => ({ ...x, day: [...x.day.filter((y) => y.ceremonyId !== cid), ...DAY_TEMPLATES[key].items.map(([start, end, title, location]) => ({ id: uid(), ceremonyId: cid, start, end, title, location, owner: "", notes: "" }))] }));
  const shown = person ? items.filter((x) => x.owner === person) : items;
  return (
    <div>
      <PageHeader eyebrow="Hậu cần" title="Kịch bản ngày cưới" desc="Lịch từng phút và người phụ trách. Lọc theo người để in lịch riêng cho từng người."
        actions={<><button className="btn-ghost" onClick={() => window.print()}><Printer size={15} /> In</button>
          <button className="btn-primary" onClick={() => update((x) => ({ ...x, day: [...x.day, { id: uid(), ceremonyId: cid, start: items.at(-1)?.end || "09:00", end: "", title: "Mục mới", location: "", owner: "", notes: "" }] }))}><Plus size={15} /> Thêm mục</button></>} />
      <div className="mb-4 flex flex-wrap gap-2">
        {(cers.length ? cers : [{ id: "main", name: "Ngày cưới" }]).map((c) => <button key={c.id} onClick={() => setCid(c.id)} className={`rounded-full border px-3 py-1.5 text-sm ${cid === c.id ? "border-primary bg-primary text-primary-foreground" : "bg-white"}`}>{c.name}</button>)}
        {people.length > 0 && <select aria-label="Xem lịch của" className="input-soft ml-auto w-auto" value={person} onChange={(e) => setPerson(e.target.value)}><option value="">Tất cả mọi người</option>{people.map((p) => <option key={p}>{p}</option>)}</select>}
      </div>
      {!items.length ? (
        <Empty icon={<Clock />} title="Chưa có kịch bản">
          Dùng mẫu từ kinh nghiệm rồi chỉnh giờ cho phù hợp:
          <div className="mt-3 flex flex-wrap justify-center gap-2">{Object.entries(DAY_TEMPLATES).map(([k, t]) => <button key={k} className="btn-primary" onClick={() => load(k)}>{t.label}</button>)}</div>
        </Empty>
      ) : (
        <Card>
          <ol className="relative space-y-3 before:absolute before:bottom-2 before:left-[54px] before:top-2 before:w-0.5 before:bg-gradient-to-b before:from-primary before:to-accent">
            {shown.map((it) => (
              <li key={it.id} className="relative grid grid-cols-[48px_1fr] gap-4">
                <div className="pt-2 text-right font-display text-lg font-semibold tabular-nums">{it.start}</div>
                <div className={`relative ml-3 rounded-2xl border bg-white p-3 ${overlaps.has(it.id) ? "border-amber-400" : ""}`}>
                  <span className="absolute -left-[19px] top-3.5 h-3 w-3 rounded-full border-2 border-white bg-primary shadow" />
                  <div className="flex flex-wrap items-center gap-2">
                    <input aria-label="Tên mục" className="min-w-0 flex-1 bg-transparent text-sm font-semibold outline-none" value={it.title} onChange={(e) => set(it.id, { title: e.target.value })} />
                    {overlaps.has(it.id) && <Chip tone="warn"><AlertTriangle size={11} /> trùng giờ cùng địa điểm</Chip>}
                    <button aria-label="Xoá" onClick={() => update((x) => ({ ...x, day: x.day.filter((y) => y.id !== it.id) }))} className="text-muted-foreground hover:text-red-700"><Trash2 size={14} /></button>
                  </div>
                  <div className="mt-2 grid gap-2 text-xs sm:grid-cols-4">
                    <label className="flex items-center gap-1"><Clock size={12} /><input type="time" aria-label={`Giờ bắt đầu: ${it.title || "mục"}`} className="input-soft py-1" value={it.start} onChange={(e) => set(it.id, { start: e.target.value })} />–<input type="time" aria-label={`Giờ kết thúc: ${it.title || "mục"}`} className="input-soft py-1" value={it.end} onChange={(e) => set(it.id, { end: e.target.value })} /></label>
                    <label className="flex items-center gap-1 sm:col-span-1"><MapPin size={12} /><input aria-label="Địa điểm" className="input-soft py-1" value={it.location} onChange={(e) => set(it.id, { location: e.target.value })} placeholder="Địa điểm" /></label>
                    <label className="flex items-center gap-1"><User size={12} /><input aria-label="Phụ trách" className="input-soft py-1" value={it.owner} onChange={(e) => set(it.id, { owner: e.target.value })} placeholder="Phụ trách" /></label>
                    <input aria-label="Ghi chú" className="input-soft py-1" value={it.notes} onChange={(e) => set(it.id, { notes: e.target.value })} placeholder="Ghi chú" />
                  </div>
                </div>
              </li>))}
          </ol>
        </Card>
      )}
    </div>
  );
}
