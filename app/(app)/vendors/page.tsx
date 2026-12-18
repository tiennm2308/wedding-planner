"use client";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Star, Store } from "lucide-react";
import { Card, ConfirmButton, Empty, Field, NumberInput, PageHeader } from "@/components/planner/ui";
import { fmtMoney, uid } from "@/lib/planner/logic";
import { patch, remove, upsert, usePlanner } from "@/lib/planner/store";
import { VENDOR_TYPES } from "@/lib/planner/templates";
import type { Currency, Vendor, VendorStatus } from "@/lib/planner/types";

const COLS: { key: VendorStatus; label: string; hint: string }[] = [
  { key: "research", label: "Tìm hiểu", hint: "xem portfolio, review" },
  { key: "contacted", label: "Đã liên hệ", hint: "hỏi lịch trống, gói" },
  { key: "quoted", label: "Có báo giá", hint: "so sánh ≥ 2–3 nơi" },
  { key: "booked", label: "Đã đặt", hint: "ký hợp đồng, cọc" },
  { key: "paid", label: "Hoàn tất", hint: "đã thanh toán đủ" },
];

const QUESTIONS: Record<string, string[]> = {
  "Nhà hàng / tiệc": ["Giá/bàn đã gồm VAT, phí phục vụ chưa?", "Số bàn tối thiểu, bàn dự phòng?", "Chính sách đổi ngày / huỷ, mức hoàn cọc", "Có MC, âm thanh, sân khấu đi kèm?"],
  "Chụp ảnh": ["Số ảnh chỉnh sửa, thời gian giao?", "Có album in? Bản quyền file gốc?", "Phụ phí ngoài giờ, di chuyển?"],
  "Quay phim": ["Độ dài phim highlight/phóng sự?", "Có flycam? Giấy phép bay?", "Thời gian giao phim?"],
  "Trang điểm": ["Có makeup thử?", "Số lần dặm lại trong ngày?", "Trang điểm cho mẹ / phù dâu giá bao nhiêu?"],
  "MC": ["Có dẫn song ngữ Việt – Nhật?", "Buổi gặp trao đổi kịch bản?", "Trang phục, thời gian có mặt?"],
};

export default function VendorsPage() {
  const d = usePlanner();
  const [type, setType] = useState("");
  const [open, setOpen] = useState<string | null>(null);
  const list = d.vendors.filter((v) => !type || v.type === type);
  const add = () => { const v: Vendor = { id: uid(), type: type || "Nhà hàng / tiệc", name: "Nhà cung cấp mới", contact: "", status: "research", quote: 0, currency: d.profile!.budgetCurrency, rating: 0, contractUrl: "", notes: "" }; upsert("vendors", v); setOpen(v.id); };
  const move = (v: Vendor, dir: number) => { const i = COLS.findIndex((c) => c.key === v.status); const n = COLS[Math.min(COLS.length - 1, Math.max(0, i + dir))]; patch("vendors", v.id, { status: n.key }); };
  const ov = open ? d.vendors.find((v) => v.id === open) : null;
  return (
    <div>
      <PageHeader eyebrow="Con người" title="Nhà cung cấp" desc="Theo dõi từ lúc tìm hiểu đến khi thanh toán xong. Liên kết với Ngân sách để thấy đặt cọc và công nợ."
        actions={<><select aria-label="Lọc theo loại nhà cung cấp" className="input-soft w-auto" value={type} onChange={(e) => setType(e.target.value)}><option value="">Mọi loại</option>{VENDOR_TYPES.map((t) => <option key={t}>{t}</option>)}</select>
          <button className="btn-primary" onClick={add}><Plus size={16} /> Thêm</button></>} />
      {d.vendors.length ? (
        <div className="-mx-4 overflow-x-auto px-4 pb-2"><div className="grid min-w-[900px] grid-cols-5 gap-3">
          {COLS.map((c) => { const items = list.filter((v) => v.status === c.key); return (
            <div key={c.key} className="rounded-2xl bg-secondary/50 p-2">
              <div className="mb-2 px-1"><div className="flex items-center justify-between text-sm font-semibold"><span>{c.label}</span><span className="text-xs text-muted-foreground">{items.length}</span></div>
                <div className="text-xs text-muted-foreground">{c.hint}</div></div>
              <div className="space-y-2">{items.map((v) => (
                <div key={v.id} className={`card-soft p-3 ${open === v.id ? "ring-2 ring-primary" : ""}`}>
                  <button className="w-full text-left" onClick={() => setOpen(open === v.id ? null : v.id)}>
                    <div className="text-xs uppercase tracking-wide text-accent">{v.type}</div>
                    <div className="truncate text-sm font-semibold">{v.name}</div>
                    {v.quote > 0 && <div className="text-xs text-muted-foreground">{fmtMoney(v.quote, v.currency, true)}</div>}
                    {v.rating > 0 && <div className="text-xs text-amber-500">{"★".repeat(v.rating)}</div>}
                  </button>
                  <div className="mt-1 flex justify-between"><button aria-label="Lùi" onClick={() => move(v, -1)} className="text-muted-foreground"><ChevronLeft size={16} /></button>
                    <button aria-label="Tiến" onClick={() => move(v, 1)} className="text-primary"><ChevronRight size={16} /></button></div>
                </div>))}</div>
            </div>); })}
        </div></div>
      ) : <Empty icon={<Store />} title="Chưa có nhà cung cấp">Bắt đầu từ nhà hàng/địa điểm và chụp ảnh — hai hạng mục cần đặt sớm nhất (9–12 tháng).</Empty>}
      {ov && <VendorEditor v={ov} onClose={() => setOpen(null)} />}
    </div>
  );
}

function VendorEditor({ v, onClose }: { v: Vendor; onClose: () => void }) {
  const set = (f: Partial<Vendor>) => patch("vendors", v.id, f);
  const d = usePlanner();
  const linked = d.budget.filter((b) => b.vendorId === v.id);
  return (
    <Card className="mt-5" title={v.name} action={<button className="text-xs text-muted-foreground" onClick={onClose}>Đóng</button>}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
        <Field label="Tên" className="sm:col-span-2"><input className="input-soft" value={v.name} onChange={(e) => set({ name: e.target.value })} /></Field>
        <Field label="Loại"><select className="input-soft" value={v.type} onChange={(e) => set({ type: e.target.value })}>{VENDOR_TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
        <Field label="Trạng thái"><select className="input-soft" value={v.status} onChange={(e) => set({ status: e.target.value as VendorStatus })}>{COLS.map((c) => <option key={c.key} value={c.key}>{c.label}</option>)}</select></Field>
        <Field label="Liên hệ" className="sm:col-span-2"><input className="input-soft" value={v.contact} onChange={(e) => set({ contact: e.target.value })} placeholder="SĐT, email, Zalo/LINE" /></Field>
        <Field label="Báo giá"><NumberInput value={v.quote} onChange={(n) => set({ quote: n })} /></Field>
        <Field label="Tiền tệ"><select className="input-soft" value={v.currency} onChange={(e) => set({ currency: e.target.value as Currency })}><option>VND</option><option>JPY</option></select></Field>
        <Field label="Đánh giá"><div className="flex gap-1 py-2">{[1, 2, 3, 4, 5].map((n) => <button key={n} onClick={() => set({ rating: n === v.rating ? 0 : n })}><Star size={20} className={n <= v.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground"} /></button>)}</div></Field>
        <Field label="Link hợp đồng / tài liệu" className="sm:col-span-3"><input className="input-soft" value={v.contractUrl} onChange={(e) => set({ contractUrl: e.target.value })} placeholder="Link Google Drive…" /></Field>
        <Field label="Ghi chú" className="sm:col-span-4"><textarea className="input-soft" value={v.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
      </div>
      {QUESTIONS[v.type] && <div className="mt-4 rounded-xl bg-accent/10 p-3 text-xs"><b>Nên hỏi trước khi ký:</b><ul className="mt-1 list-disc pl-4">{QUESTIONS[v.type].map((q) => <li key={q}>{q}</li>)}</ul></div>}
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>{linked.length ? `Liên kết ngân sách: ${linked.map((b) => b.name).join(", ")}` : "Chưa liên kết hạng mục ngân sách (chọn ở trang Ngân sách)."}</span>
        <ConfirmButton onConfirm={() => { remove("vendors", v.id); onClose(); }}>Xoá</ConfirmButton>
      </div>
    </Card>
  );
}
