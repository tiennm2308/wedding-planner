"use client";
import { useState } from "react";
import { Plus, ShieldAlert } from "lucide-react";
import { Card, Chip, ConfirmButton, Empty, Field, PageHeader } from "@/components/planner/ui";
import { riskLevel, riskScore, uid } from "@/lib/planner/logic";
import { patch, remove, upsert, usePlanner } from "@/lib/planner/store";
import type { Risk } from "@/lib/planner/types";

const CATS = ["Thời tiết", "Chi phí", "Giấy tờ", "Di chuyển", "Nhà cung cấp", "Khách mời", "Sức khoẻ", "Khác"];
const cellColor = (s: number) => (s >= 15 ? "bg-red-500/80 text-white" : s >= 8 ? "bg-amber-400/80" : "bg-emerald-400/60");

export default function RisksPage() {
  const d = usePlanner();
  const [sel, setSel] = useState<string | null>(null);
  const open = d.risks.filter((r) => r.status !== "closed");
  const sorted = [...d.risks].sort((a, b) => riskScore(b) - riskScore(a));
  const r = sel ? d.risks.find((x) => x.id === sel) : null;
  return (
    <div>
      <PageHeader eyebrow="Hậu cần" title="Quản lý rủi ro" desc="Điểm = khả năng × mức ảnh hưởng (1–5). Rủi ro đỏ cần có phương án dự phòng rõ ràng và người chịu trách nhiệm."
        actions={<button className="btn-primary" onClick={() => { const x: Risk = { id: uid(), title: "Rủi ro mới", category: "Khác", likelihood: 2, impact: 2, mitigation: "", contingency: "", owner: "", status: "open" }; upsert("risks", x); setSel(x.id); }}><Plus size={15} /> Thêm</button>} />
      {!d.risks.length ? <Empty icon={<ShieldAlert />} title="Chưa có rủi ro" /> : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          <Card title="Ma trận rủi ro" className="lg:col-span-2">
            <div className="flex gap-2">
              <div className="flex flex-col justify-between py-1 text-[10px] text-muted-foreground [writing-mode:vertical-rl] rotate-180">Khả năng xảy ra →</div>
              <div className="flex-1">
                <div className="grid grid-cols-5 gap-1">
                  {[5, 4, 3, 2, 1].flatMap((l) => [1, 2, 3, 4, 5].map((i) => { const here = open.filter((x) => x.likelihood === l && x.impact === i); return (
                    <div key={`${l}-${i}`} className={`flex aspect-square flex-wrap content-center items-center justify-center gap-0.5 rounded-lg p-0.5 ${cellColor(l * i)}`}>
                      {here.map((x) => <button key={x.id} title={x.title} onClick={() => setSel(x.id)} className={`h-4 w-4 rounded-full border-2 border-white bg-primary ${sel === x.id ? "ring-2 ring-foreground" : ""}`} />)}
                    </div>); }))}
                </div>
                <div className="mt-1 text-center text-[10px] text-muted-foreground">Mức ảnh hưởng →</div>
              </div>
            </div>
          </Card>
          <Card title="Sổ rủi ro" className="lg:col-span-3">
            <div className="space-y-2">{sorted.map((x) => { const s = riskScore(x), lv = riskLevel(s); return (
              <button key={x.id} onClick={() => setSel(x.id)} className={`flex w-full items-center gap-3 rounded-xl border bg-white p-3 text-left ${sel === x.id ? "ring-2 ring-primary" : ""} ${x.status === "closed" ? "opacity-50" : ""}`}>
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-bold ${cellColor(s)}`}>{s}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{x.title}</span><span className="text-[11px] text-muted-foreground">{x.category}{x.owner ? ` · ${x.owner}` : ""}</span></span>
                <Chip tone={x.status === "closed" ? "default" : lv === "high" ? "bad" : lv === "medium" ? "warn" : "good"}>{x.status === "closed" ? "đã đóng" : x.status === "watch" ? "theo dõi" : "mở"}</Chip>
              </button>); })}</div>
          </Card>
        </div>
      )}
      {r && (
        <Card title="Chi tiết rủi ro" className="mt-4" action={<button className="text-xs text-muted-foreground" onClick={() => setSel(null)}>Đóng</button>}>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
            <Field label="Rủi ro" className="sm:col-span-2"><input className="input-soft" value={r.title} onChange={(e) => patch("risks", r.id, { title: e.target.value })} /></Field>
            <Field label="Nhóm"><select className="input-soft" value={r.category} onChange={(e) => patch("risks", r.id, { category: e.target.value })}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Trạng thái"><select className="input-soft" value={r.status} onChange={(e) => patch("risks", r.id, { status: e.target.value as Risk["status"] })}><option value="open">Mở</option><option value="watch">Theo dõi</option><option value="closed">Đã đóng</option></select></Field>
            <Field label={`Khả năng: ${r.likelihood}`}><input type="range" min={1} max={5} value={r.likelihood} onChange={(e) => patch("risks", r.id, { likelihood: +e.target.value })} className="w-full accent-[hsl(var(--primary))]" /></Field>
            <Field label={`Ảnh hưởng: ${r.impact}`}><input type="range" min={1} max={5} value={r.impact} onChange={(e) => patch("risks", r.id, { impact: +e.target.value })} className="w-full accent-[hsl(var(--primary))]" /></Field>
            <Field label="Người phụ trách" className="sm:col-span-2"><input className="input-soft" value={r.owner} onChange={(e) => patch("risks", r.id, { owner: e.target.value })} /></Field>
            <Field label="Phòng ngừa" className="sm:col-span-2"><textarea className="input-soft min-h-[90px]" value={r.mitigation} onChange={(e) => patch("risks", r.id, { mitigation: e.target.value })} /></Field>
            <Field label="Phương án dự phòng (nếu xảy ra)" className="sm:col-span-2"><textarea className="input-soft min-h-[90px]" value={r.contingency} onChange={(e) => patch("risks", r.id, { contingency: e.target.value })} /></Field>
          </div>
          <div className="mt-2 text-right"><ConfirmButton onConfirm={() => { remove("risks", r.id); setSel(null); }}>Xoá</ConfirmButton></div>
        </Card>
      )}
    </div>
  );
}
