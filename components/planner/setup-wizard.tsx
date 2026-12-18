"use client";
import { useState } from "react";
import { Heart, Sparkles } from "lucide-react";
import { setupWedding, uid, todayIso } from "@/lib/planner/logic";
import { update } from "@/lib/planner/store";
import { CEREMONY_KINDS } from "@/lib/planner/templates";
import type { Currency, WeddingProfile } from "@/lib/planner/types";
import { Field, NumberInput } from "./ui";

const STEPS = ["Cặp đôi", "Ngày & nơi", "Quy mô & ngân sách", "Nghi lễ", "Bắt đầu"];

export function SetupWizard({ onDone }: { onDone?: () => void }) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState({
    partnerA: "", partnerB: "", weddingDate: "", timezone: "Asia/Ho_Chi_Minh", city: "",
    guestTarget: 0, budgetTotal: 0, budgetCurrency: "VND" as Currency, displayCurrency: "VND" as Currency,
    fxRate: 0, fxDate: todayIso(), kinds: ["an-hoi", "vu-quy", "thanh-hon", "tiec-vn"] as string[],
    checklist: true, budget: true, risks: true,
  });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((x) => ({ ...x, [k]: v }));
  const canNext = [f.partnerA.trim() && f.partnerB.trim(), !!f.weddingDate, true, true, true][step];

  function finish() {
    const profile: WeddingProfile = {
      partnerA: f.partnerA.trim(), partnerB: f.partnerB.trim(), weddingDate: f.weddingDate, timezone: f.timezone,
      city: f.city.trim(), guestTarget: f.guestTarget, budgetTotal: f.budgetTotal, budgetCurrency: f.budgetCurrency,
      displayCurrency: f.displayCurrency,
      fx: f.fxRate > 0 ? { jpyToVnd: f.fxRate, date: f.fxDate, source: "Nhập tay" } : null,
      ceremonies: CEREMONY_KINDS.filter((c) => f.kinds.includes(c.kind)).map((c) => ({
        id: uid(), kind: c.kind, name: c.name, date: c.kind === "an-hoi" || c.kind === "dam-ngo" ? "" : f.weddingDate,
        time: "", location: "", country: c.country, guests: 0,
      })),
      createdAt: new Date().toISOString(),
    };
    update((d) => setupWedding(d, profile, { checklist: f.checklist, budget: f.budget, risks: f.risks }));
    onDone?.();
  }

  return (
    <div className="mx-auto max-w-2xl py-6">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
          <Heart className="animate-pulse" />
        </div>
        <h1 className="font-display text-4xl font-semibold shimmer-gold">Bắt đầu kế hoạch cưới</h1>
        <p className="mt-2 text-sm text-muted-foreground">5 bước, khoảng 2 phút. Mọi thông tin đều sửa được sau.</p>
      </div>
      <ol className="mb-6 flex items-center justify-between gap-1">
        {STEPS.map((s, i) => (
          <li key={s} className="flex flex-1 flex-col items-center gap-1 text-center">
            <span className={`grid h-8 w-8 place-items-center rounded-full text-sm font-semibold transition ${i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{i + 1}</span>
            <span className={`hidden text-[11px] sm:block ${i === step ? "font-semibold" : "text-muted-foreground"}`}>{s}</span>
          </li>
        ))}
      </ol>
      <div className="card-soft space-y-4 p-6">
        {step === 0 && (<>
          <Field label="Tên cô dâu"><input className="input-soft" value={f.partnerA} onChange={(e) => set("partnerA", e.target.value)} autoFocus /></Field>
          <Field label="Tên chú rể"><input className="input-soft" value={f.partnerB} onChange={(e) => set("partnerB", e.target.value)} /></Field>
        </>)}
        {step === 1 && (<>
          <Field label="Ngày cưới chính" hint="Checklist sẽ tự tính hạn chót ngược từ ngày này."><input type="date" className="input-soft" value={f.weddingDate} onChange={(e) => set("weddingDate", e.target.value)} /></Field>
          <Field label="Múi giờ của ngày cưới">
            <select className="input-soft" value={f.timezone} onChange={(e) => set("timezone", e.target.value)}>
              <option value="Asia/Ho_Chi_Minh">Việt Nam (UTC+7)</option><option value="Asia/Tokyo">Nhật Bản (UTC+9)</option>
            </select>
          </Field>
          <Field label="Thành phố"><input className="input-soft" value={f.city} onChange={(e) => set("city", e.target.value)} placeholder="Ví dụ: Hà Nội / Tokyo" /></Field>
        </>)}
        {step === 2 && (<>
          <Field label="Số khách dự kiến"><NumberInput value={f.guestTarget} onChange={(n) => set("guestTarget", n)} /></Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Tổng ngân sách" className="col-span-2"><NumberInput value={f.budgetTotal} onChange={(n) => set("budgetTotal", n)} /></Field>
            <Field label="Tiền tệ"><select className="input-soft" value={f.budgetCurrency} onChange={(e) => set("budgetCurrency", e.target.value as Currency)}><option>VND</option><option>JPY</option></select></Field>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Tỷ giá 1 JPY = ? VND" className="col-span-2" hint="Không bắt buộc. Ghi theo ngày, không tự cập nhật."><NumberInput value={f.fxRate} onChange={(n) => set("fxRate", n)} placeholder="ví dụ 170" /></Field>
            <Field label="Hiển thị bằng"><select className="input-soft" value={f.displayCurrency} onChange={(e) => set("displayCurrency", e.target.value as Currency)}><option>VND</option><option>JPY</option></select></Field>
          </div>
        </>)}
        {step === 3 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {CEREMONY_KINDS.map((c) => (
              <label key={c.kind} className={`flex cursor-pointer items-center gap-3 rounded-xl border p-3 text-sm transition ${f.kinds.includes(c.kind) ? "border-primary bg-primary/5" : "bg-white"}`}>
                <input type="checkbox" className="accent-[hsl(var(--primary))]" checked={f.kinds.includes(c.kind)}
                  onChange={(e) => set("kinds", e.target.checked ? [...f.kinds, c.kind] : f.kinds.filter((k) => k !== c.kind))} />
                <span className="flex-1">{c.name}</span><span className="text-xs text-muted-foreground">{c.country === "VN" ? "🇻🇳" : "🇯🇵"}</span>
              </label>
            ))}
          </div>
        )}
        {step === 4 && (
          <div className="space-y-3">
            <p className="flex items-center gap-2 text-sm"><Sparkles size={16} className="text-accent" /> Dùng kinh nghiệm tổ chức cưới để tạo sẵn:</p>
            {([["checklist", "Checklist ~27 đầu việc theo mốc thời gian, có phụ thuộc & đường găng"], ["budget", "Phân bổ ngân sách gợi ý theo 10 hạng mục"], ["risks", "Sổ rủi ro 10 mục thường gặp cho cưới Việt – Nhật"]] as const).map(([k, label]) => (
              <label key={k} className="flex items-center gap-3 rounded-xl border bg-white p-3 text-sm">
                <input type="checkbox" checked={f[k]} onChange={(e) => set(k, e.target.checked)} /> {label}
              </label>
            ))}
            <p className="text-xs text-muted-foreground">Chỉ là mẫu chung; thông tin thật của hai bạn do bạn nhập.</p>
          </div>
        )}
      </div>
      <div className="mt-5 flex justify-between">
        <button className="btn-ghost" disabled={step === 0} onClick={() => setStep(step - 1)}>Quay lại</button>
        {step < STEPS.length - 1
          ? <button className="btn-primary" disabled={!canNext} onClick={() => setStep(step + 1)}>Tiếp tục</button>
          : <button className="btn-primary" onClick={finish}><Heart size={16} /> Tạo kế hoạch</button>}
      </div>
    </div>
  );
}
