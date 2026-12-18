"use client";
import { useState } from "react";
import { CheckCircle2, Circle, Gift, Plus, Trash2 } from "lucide-react";
import { Bar, Card, NumberInput, PageHeader, Stat } from "@/components/planner/ui";
import { fmtMoney, giftTotals, uid } from "@/lib/planner/logic";
import { patch, update, usePlanner } from "@/lib/planner/store";
import type { Currency } from "@/lib/planner/types";

export default function PostWeddingPage() {
  const d = usePlanner();
  const [q, setQ] = useState(""); const [onlyPending, setOnlyPending] = useState(false);
  const totals = giftTotals(d.guests);
  const attended = d.guests.filter((g) => g.rsvp === "yes");
  const thanked = attended.filter((g) => g.thanked).length;
  const shown = attended.filter((g) => (!q || g.name.toLowerCase().includes(q.toLowerCase())) && (!onlyPending || !g.thanked));
  const doneChecklist = d.postChecklist.filter((x) => x.done).length;
  return (
    <div>
      <PageHeader eyebrow="Sau cưới" title="Tiền mừng, quà & lời cảm ơn" desc="Ghi sổ tiền mừng theo từng khách (VND/JPY), quà tặng và theo dõi đã cảm ơn ai." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Tiền mừng VND" value={fmtMoney(totals.VND.bride + totals.VND.groom + totals.VND.both, "VND", true)} hint={`Gái ${fmtMoney(totals.VND.bride, "VND", true)} · Trai ${fmtMoney(totals.VND.groom, "VND", true)}`} />
        <Stat label="Tiền mừng JPY" value={fmtMoney(totals.JPY.bride + totals.JPY.groom + totals.JPY.both, "JPY", true)} hint={`Gái ${fmtMoney(totals.JPY.bride, "JPY", true)} · Trai ${fmtMoney(totals.JPY.groom, "JPY", true)}`} />
        <Stat label="Đã cảm ơn" value={`${thanked}/${attended.length}`} tone={thanked === attended.length && attended.length ? "good" : "warn"} />
        <Stat label="Việc sau cưới" value={`${doneChecklist}/${d.postChecklist.length}`} />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Sổ tiền mừng" className="lg:col-span-2" action={<label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={onlyPending} onChange={(e) => setOnlyPending(e.target.checked)} /> Chưa cảm ơn</label>}>
          <input aria-label="Tìm khách" type="search" className="input-soft mb-3" placeholder="Tìm khách…" value={q} onChange={(e) => setQ(e.target.value)} />
          {attended.length ? <div className="divide-y">{shown.map((g) => (
            <div key={g.id} className="grid grid-cols-[1fr_130px_80px_auto] items-center gap-2 py-2 text-sm">
              <div className="min-w-0"><div className="truncate font-medium">{g.name}</div><div className="text-xs text-muted-foreground">{g.side === "bride" ? "Nhà gái" : g.side === "groom" ? "Nhà trai" : "Chung"}</div></div>
              <NumberInput value={g.giftAmount} onChange={(n) => patch("guests", g.id, { giftAmount: n })} placeholder="Số tiền" />
              <select aria-label={`Tiền tệ quà của ${g.name}`} className="input-soft" value={g.giftCurrency} onChange={(e) => patch("guests", g.id, { giftCurrency: e.target.value as Currency })}><option>VND</option><option>JPY</option></select>
              <button onClick={() => patch("guests", g.id, { thanked: !g.thanked })} className={`flex items-center gap-1 text-xs ${g.thanked ? "text-emerald-700" : "text-muted-foreground"}`}>{g.thanked ? <CheckCircle2 size={16} /> : <Circle size={16} />} cảm ơn</button>
            </div>))}</div> : <p className="text-sm text-muted-foreground">Sổ tiền mừng dùng danh sách khách có RSVP “Tham dự”.</p>}
        </Card>
        <div className="space-y-4">
          <Card title="Việc sau cưới">
            <Bar value={doneChecklist} max={d.postChecklist.length || 1} tone="good" className="mb-3" />
            <ul className="space-y-1.5">{d.postChecklist.map((x) => (
              <li key={x.id}><label className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1" checked={x.done} onChange={(e) => update((y) => ({ ...y, postChecklist: y.postChecklist.map((z) => (z.id === x.id ? { ...z, done: e.target.checked } : z)) }))} />
                <span className={x.done ? "text-muted-foreground line-through" : ""}>{x.title}</span></label></li>))}</ul>
          </Card>
          <Card title="Quà tặng" action={<button aria-label="Thêm quà tặng" className="btn-ghost text-xs" onClick={() => update((y) => ({ ...y, gifts: [...y.gifts, { id: uid(), from: "", item: "", thanked: false }] }))}><Plus size={14} /></button>}>
            <div className="space-y-2">{d.gifts.map((g) => { const set = (f: Partial<typeof g>) => update((y) => ({ ...y, gifts: y.gifts.map((z) => (z.id === g.id ? { ...z, ...f } : z)) })); return (
              <div key={g.id} className="grid grid-cols-[auto_1fr_1fr_auto] items-center gap-2"><Gift size={14} className="text-accent" />
                <input aria-label="Từ ai" className="input-soft py-1 text-xs" value={g.from} onChange={(e) => set({ from: e.target.value })} placeholder="Từ ai" />
                <input aria-label="Quà gì" className="input-soft py-1 text-xs" value={g.item} onChange={(e) => set({ item: e.target.value })} placeholder="Quà gì" />
                <div className="flex gap-1"><input type="checkbox" title="Đã cảm ơn" checked={g.thanked} onChange={(e) => set({ thanked: e.target.checked })} />
                  <button aria-label="Xoá" onClick={() => update((y) => ({ ...y, gifts: y.gifts.filter((z) => z.id !== g.id) }))}><Trash2 size={13} /></button></div>
              </div>); })}{!d.gifts.length && <p className="text-xs text-muted-foreground">Chưa có quà.</p>}</div>
          </Card>
        </div>
      </div>
    </div>
  );
}
