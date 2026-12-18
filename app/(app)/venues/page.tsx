"use client";
import { Check, Landmark, Plus, Trophy } from "lucide-react";
import { Bar, Card, Chip, ConfirmButton, Empty, NumberInput, PageHeader } from "@/components/planner/ui";
import { convert, fmtMoney, rsvpStats, uid, venueCost, venueScore } from "@/lib/planner/logic";
import { patch, remove, update, upsert, usePlanner } from "@/lib/planner/store";
import { VENUE_CRITERIA } from "@/lib/planner/templates";
import type { Currency, Venue } from "@/lib/planner/types";

export default function VenuesPage() {
  const d = usePlanner(); const p = d.profile!;
  const guests = Math.max(p.guestTarget, rsvpStats(d.guests).yes);
  const ranked = [...d.venues].map((v) => ({ v, score: venueScore(v, d.venueWeights), cost: venueCost(v, guests) })).sort((a, b) => b.score - a.score);
  const add = () => upsert("venues", { id: uid(), name: `Phương án ${String.fromCharCode(65 + d.venues.length)}`, city: p.city, country: p.timezone === "Asia/Tokyo" ? "JP" : "VN", capacity: 0, pricePerGuest: 0, fixedCost: 0, currency: p.budgetCurrency, scores: {}, pros: "", cons: "", selected: false } as Venue);
  const set = (v: Venue, f: Partial<Venue>) => patch("venues", v.id, f);
  return (
    <div>
      <PageHeader eyebrow="Quyết định" title="So sánh địa điểm" desc={`Chấm điểm 1–5 cho từng tiêu chí; trọng số do bạn chỉnh. Chi phí ước tính cho ${guests || "?"} khách.`}
        actions={<button className="btn-primary" onClick={add}><Plus size={16} /> Thêm phương án</button>} />
      {!d.venues.length ? <Empty icon={<Landmark />} title="Chưa có phương án">Nên so sánh ít nhất 3 nơi. Hỏi kỹ phương án khi mưa và chi phí ẩn (phí phục vụ, phụ thu ngày đẹp).</Empty> : (<>
        <div className="mb-5 grid gap-3 md:grid-cols-3">{ranked.slice(0, 3).map(({ v, score, cost }, i) => (
          <div key={v.id} className={`card-soft relative overflow-hidden p-4 ${i === 0 ? "ring-2 ring-accent" : ""}`}>
            {i === 0 && <Trophy className="absolute right-3 top-3 text-accent" size={20} />}
            <div className="text-xs text-muted-foreground">#{i + 1}</div><div className="font-display text-xl font-semibold">{v.name}</div>
            <div className="mt-2 flex items-end justify-between"><div className="font-display text-4xl font-semibold text-primary">{score}</div><div className="text-right text-xs text-muted-foreground">ước tính<br /><b className="text-foreground">{fmtMoney(cost, v.currency, true)}</b></div></div>
            <Bar value={score} className="mt-2" tone={i === 0 ? "gold" : "primary"} />
            {v.selected && <Chip tone="good"><Check size={12} /> Đã chọn</Chip>}
          </div>))}</div>
        <Card title="Bảng so sánh">
          <div className="-mx-4 overflow-x-auto px-4"><table className="w-full min-w-[720px] text-sm">
            <thead><tr className="text-left text-xs text-muted-foreground"><th className="py-2">Tiêu chí</th><th className="w-24">Trọng số</th>{d.venues.map((v) => <th key={v.id} className="px-2"><input className="w-full rounded-lg bg-transparent font-semibold text-foreground outline-none focus:bg-white" value={v.name} onChange={(e) => set(v, { name: e.target.value })} /></th>)}</tr></thead>
            <tbody>
              {VENUE_CRITERIA.map((c) => (
                <tr key={c.key} className="border-t"><td className="py-2">{c.label}</td>
                  <td><input type="range" min={0} max={5} value={d.venueWeights[c.key] ?? c.weight} onChange={(e) => update((x) => ({ ...x, venueWeights: { ...x.venueWeights, [c.key]: +e.target.value } }))} className="w-20 accent-[hsl(var(--primary))]" /> <span className="text-xs">{d.venueWeights[c.key] ?? c.weight}</span></td>
                  {d.venues.map((v) => <td key={v.id} className="px-2"><div className="flex gap-0.5">{[1, 2, 3, 4, 5].map((n) => (
                    <button key={n} onClick={() => set(v, { scores: { ...v.scores, [c.key]: n } })} className={`h-6 w-6 rounded-md text-[11px] ${n <= (v.scores[c.key] ?? 0) ? "bg-primary text-primary-foreground" : "bg-muted"}`}>{n}</button>))}</div></td>)}
                </tr>))}
              <tr className="border-t"><td className="py-2">Sức chứa</td><td />{d.venues.map((v) => <td key={v.id} className="px-2"><NumberInput value={v.capacity} onChange={(n) => set(v, { capacity: n })} className={`input-soft ${v.capacity && guests > v.capacity ? "border-red-400" : ""}`} /></td>)}</tr>
              <tr className="border-t"><td className="py-2">Giá / khách</td><td />{d.venues.map((v) => <td key={v.id} className="px-2"><NumberInput value={v.pricePerGuest} onChange={(n) => set(v, { pricePerGuest: n })} /></td>)}</tr>
              <tr className="border-t"><td className="py-2">Chi phí cố định</td><td />{d.venues.map((v) => <td key={v.id} className="px-2"><NumberInput value={v.fixedCost} onChange={(n) => set(v, { fixedCost: n })} /></td>)}</tr>
              <tr className="border-t"><td className="py-2">Tiền tệ</td><td />{d.venues.map((v) => <td key={v.id} className="px-2"><select className="input-soft" value={v.currency} onChange={(e) => set(v, { currency: e.target.value as Currency })}><option>VND</option><option>JPY</option></select></td>)}</tr>
              <tr className="border-t bg-secondary/40 font-semibold"><td className="py-2">Tổng ước tính</td><td />{d.venues.map((v) => { const c = venueCost(v, guests), conv = convert(c, v.currency, p.displayCurrency, p.fx); return <td key={v.id} className="px-2">{fmtMoney(c, v.currency, true)}{v.currency !== p.displayCurrency && conv !== null && <div className="text-[10px] font-normal text-muted-foreground">≈ {fmtMoney(conv, p.displayCurrency, true)}</div>}</td>; })}</tr>
              <tr className="border-t font-semibold"><td className="py-2">Điểm</td><td />{d.venues.map((v) => <td key={v.id} className="px-2 font-display text-xl text-primary">{venueScore(v, d.venueWeights)}</td>)}</tr>
              <tr className="border-t"><td className="py-2 align-top">Ưu / nhược</td><td />{d.venues.map((v) => <td key={v.id} className="space-y-1 px-2 py-2"><textarea className="input-soft text-xs" placeholder="Ưu điểm" value={v.pros} onChange={(e) => set(v, { pros: e.target.value })} /><textarea className="input-soft text-xs" placeholder="Nhược điểm" value={v.cons} onChange={(e) => set(v, { cons: e.target.value })} /></td>)}</tr>
              <tr className="border-t"><td className="py-2" /><td />{d.venues.map((v) => <td key={v.id} className="space-x-2 px-2 py-2">
                <button className={v.selected ? "btn-primary" : "btn-ghost"} onClick={() => update((x) => ({ ...x, venues: x.venues.map((y) => ({ ...y, selected: y.id === v.id ? !v.selected : false })) }))}>{v.selected ? "Đã chọn" : "Chọn"}</button>
                <ConfirmButton onConfirm={() => remove("venues", v.id)}>Xoá</ConfirmButton></td>)}</tr>
            </tbody></table></div>
        </Card></>)}
    </div>
  );
}
