"use client";
import { useState } from "react";
import { ImagePlus, Plus, Trash2 } from "lucide-react";
import { Card, Field, NumberInput, PageHeader } from "@/components/planner/ui";
import { uid } from "@/lib/planner/logic";
import { update, usePlanner } from "@/lib/planner/store";
import { PALETTES } from "@/lib/planner/templates";
import type { Concept } from "@/lib/planner/types";

const STYLES = ["Cổ điển sang trọng", "Vintage", "Tối giản hiện đại", "Vườn / ngoài trời", "Truyền thống Việt", "Wa-modern (和モダン)", "Boho", "Biển"];
const DECOR = ["Cổng hoa", "Backdrop sân khấu", "Bàn gallery ảnh", "Hoa bàn tiệc", "Lối đi (aisle)", "Bàn ký tên / sổ lưu bút", "Hộp tiền mừng", "Bảng chào mừng", "Hoa cầm tay", "Tráp ăn hỏi"];

export default function ConceptPage() {
  const d = usePlanner(); const c = d.concept;
  const set = (f: Partial<Concept>) => update((x) => ({ ...x, concept: { ...x.concept, ...f } }));
  const [url, setUrl] = useState(""); const [tag, setTag] = useState("");
  const tags = [...new Set(c.mood.map((m) => m.tag).filter(Boolean))];
  const [filter, setFilter] = useState("");
  return (
    <div>
      <PageHeader eyebrow="Quyết định" title="Wedding Concept" desc="Phong cách, bảng màu, moodboard và danh sách trang trí — để mọi nhà cung cấp nhìn cùng một hình dung." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Phong cách & chủ đề">
          <Field label="Chủ đề"><input className="input-soft" value={c.theme} onChange={(e) => set({ theme: e.target.value })} placeholder="Ví dụ: Mùa xuân ấm áp" /></Field>
          <div className="mt-3 flex flex-wrap gap-1.5">{STYLES.map((s) => (
            <button key={s} onClick={() => set({ style: s })} className={`rounded-full border px-3 py-1 text-xs ${c.style === s ? "border-primary bg-primary text-primary-foreground" : "bg-white"}`}>{s}</button>))}</div>
          <Field label="Ghi chú cho nhà cung cấp" className="mt-3"><textarea className="input-soft min-h-[90px]" value={c.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
        </Card>
        <Card title="Bảng màu" className="lg:col-span-2">
          <div className="mb-4 flex h-20 overflow-hidden rounded-2xl border">{(c.palette.length ? c.palette : ["#eee"]).map((col, i) => (
            <label key={i} className="relative flex-1 cursor-pointer" style={{ background: col }}>
              <input type="color" className="absolute inset-0 opacity-0" value={col} onChange={(e) => set({ palette: c.palette.map((x, j) => (j === i ? e.target.value : x)) })} />
              <span className="absolute bottom-1 left-1 rounded bg-white/80 px-1 font-mono text-xs">{col}</span></label>))}</div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">{PALETTES.map((pl) => (
            <button key={pl.name} onClick={() => set({ palette: pl.colors })} className="rounded-xl border bg-white p-2 text-left transition hover:border-primary">
              <div className="flex h-6 overflow-hidden rounded-md">{pl.colors.map((x) => <span key={x} className="flex-1" style={{ background: x }} />)}</div>
              <div className="mt-1 text-xs">{pl.name}</div></button>))}</div>
          <p className="mt-2 text-xs text-muted-foreground">Bấm vào từng ô màu để chỉnh. Kinh nghiệm: 1 màu chủ đạo, 1–2 màu nhấn, còn lại trung tính.</p>
        </Card>
      </div>
      <Card title="Moodboard" className="mt-4" action={tags.length > 0 && <select aria-label="Lọc ảnh theo nhãn" className="input-soft w-auto text-xs" value={filter} onChange={(e) => setFilter(e.target.value)}><option value="">Tất cả</option>{tags.map((t) => <option key={t}>{t}</option>)}</select>}>
        <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_160px_auto]">
          <input aria-label="Dán link ảnh (https://) từ Pinterest, Instagram, Drive" className="input-soft" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="Dán link ảnh (https://…) từ Pinterest, Instagram, Drive…" />
          <input aria-label="Nhãn: hoa, váy, bàn tiệc" className="input-soft" value={tag} onChange={(e) => setTag(e.target.value)} placeholder="Nhãn: hoa, váy, bàn tiệc…" />
          <button className="btn-primary" disabled={!/^https:\/\//.test(url)} onClick={() => { set({ mood: [...c.mood, { id: uid(), url, tag, note: "" }] }); setUrl(""); }}><ImagePlus size={15} /> Thêm</button>
        </div>
        {c.mood.length ? <div className="columns-2 gap-3 sm:columns-3 lg:columns-4">{c.mood.filter((m) => !filter || m.tag === filter).map((m) => (
          <figure key={m.id} className="group relative mb-3 break-inside-avoid overflow-hidden rounded-2xl border bg-white">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={m.url} alt={m.tag || "moodboard"} referrerPolicy="no-referrer" loading="lazy" className="w-full object-cover" />
            <figcaption className="flex items-center justify-between p-2 text-xs"><span className="text-muted-foreground">{m.tag}</span>
              <button aria-label="Xoá ảnh" onClick={() => set({ mood: c.mood.filter((x) => x.id !== m.id) })} className="opacity-0 transition group-hover:opacity-100"><Trash2 size={14} /></button></figcaption>
          </figure>))}</div> : <p className="text-sm text-muted-foreground">Chưa có ảnh. Ảnh chỉ là link, không tải lên đâu cả.</p>}
      </Card>
      <Card title="Danh sách trang trí" className="mt-4" action={<button className="btn-ghost text-xs" onClick={() => set({ decor: [...c.decor, { id: uid(), name: "Hạng mục mới", qty: 1, owner: "", done: false }] })}><Plus size={14} /> Thêm</button>}>
        {!c.decor.length && <div className="mb-3 flex flex-wrap gap-1.5">{DECOR.map((x) => <button key={x} className="rounded-full border bg-white px-3 py-1 text-xs hover:border-primary" onClick={() => set({ decor: [...c.decor, { id: uid(), name: x, qty: 1, owner: "", done: false }] })}>+ {x}</button>)}</div>}
        <div className="divide-y">{c.decor.map((it) => { const upd = (f: Partial<typeof it>) => set({ decor: c.decor.map((x) => (x.id === it.id ? { ...x, ...f } : x)) }); return (
          <div key={it.id} className="grid grid-cols-[auto_1fr_70px_1fr_auto] items-center gap-2 py-2">
            <input type="checkbox" aria-label={`Đã xong: ${it.name}`} checked={it.done} onChange={(e) => upd({ done: e.target.checked })} />
            <input aria-label="Hạng mục trang trí" className={`input-soft ${it.done ? "line-through opacity-60" : ""}`} value={it.name} onChange={(e) => upd({ name: e.target.value })} />
            <NumberInput label="Số lượng" value={it.qty} onChange={(n) => upd({ qty: n })} />
            <input aria-label="Ai lo" className="input-soft" value={it.owner} onChange={(e) => upd({ owner: e.target.value })} placeholder="Ai lo" />
            <button aria-label="Xoá" onClick={() => set({ decor: c.decor.filter((x) => x.id !== it.id) })} className="text-muted-foreground hover:text-red-700"><Trash2 size={15} /></button>
          </div>); })}</div>
      </Card>
    </div>
  );
}
