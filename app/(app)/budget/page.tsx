"use client";
import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Plus, Trash2 } from "lucide-react";
import { Bar, Card, Chip, CHART_COLORS, ConfirmButton, Donut, Field, NumberInput, PageHeader, Stat } from "@/components/planner/ui";
import { budgetSummary, committedOf, convert, fmtDate, fmtMoney, outstandingOf, paidOf, todayIso, uid } from "@/lib/planner/logic";
import { patch, remove, update, upsert, usePlanner } from "@/lib/planner/store";
import { BUDGET_GUIDE } from "@/lib/planner/templates";
import type { BudgetItem, Currency, Payment } from "@/lib/planner/types";

export default function BudgetPage() {
  const d = usePlanner();
  const p = d.profile!;
  const s = budgetSummary(d.budget, p);
  const [open, setOpen] = useState<string | null>(null);
  const cats = [...new Set([...BUDGET_GUIDE.map((g) => g.category), ...d.budget.map((b) => b.category)])];
  const catRows = cats.map((c, i) => ({ c, color: CHART_COLORS[i % CHART_COLORS.length], v: s.byCategory[c] ?? { estimate: 0, committed: 0, paid: 0 },
    guide: BUDGET_GUIDE.find((g) => g.category === c)?.share ?? null })).filter((r) => r.v.estimate || r.v.committed);
  const disp = (n: number) => fmtMoney(n, s.currency);

  function addItem(category = "Khác") {
    const b: BudgetItem = { id: uid(), category, name: "Hạng mục mới", currency: p.budgetCurrency, estimate: 0, contract: 0, vendorId: null, payments: [], notes: "" };
    upsert("budget", b); setOpen(b.id);
  }

  return (
    <div>
      <PageHeader eyebrow="Kế hoạch" title="Quản lý ngân sách" desc="Dự toán → hợp đồng → đặt cọc → thanh toán. Hỗ trợ song song VND và JPY với tỷ giá bạn tự nhập (có ngày)."
        actions={<>
          <div className="flex rounded-xl border bg-white p-0.5 text-sm">{(["VND", "JPY"] as Currency[]).map((c) => (
            <button key={c} onClick={() => update((x) => ({ ...x, profile: { ...x.profile!, displayCurrency: c } }))} className={`rounded-lg px-3 py-1.5 ${s.currency === c ? "bg-primary text-primary-foreground" : ""}`}>{c}</button>))}</div>
          <button className="btn-primary" onClick={() => addItem()}><Plus size={16} /> Hạng mục</button></>} />

      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Ngân sách" value={!s.budgetSet ? "Chưa đặt" : s.total !== null ? fmtMoney(s.total, s.currency, true) : "–"}
          hint={!s.budgetSet ? <Link href="/settings" className="underline">Đặt tổng ngân sách ở Cài đặt</Link> : s.total === null ? "Cần tỷ giá để quy đổi" : `${fmtMoney(p.budgetTotal, p.budgetCurrency, true)} gốc`} />
        <Stat label="Dự kiến chi" value={fmtMoney(s.committed, s.currency, true)} hint={`Đã ký ${s.signedCount} hợp đồng · ${fmtMoney(s.signed, s.currency, true)}`} />
        <Stat label="Đã trả" value={fmtMoney(s.paid, s.currency, true)} tone="good" hint={s.committed ? `${Math.round((100 * s.paid) / s.committed)}% dự kiến chi` : undefined} />
        <Stat label={s.remaining !== null && s.remaining < 0 ? "Vượt ngân sách" : "Còn lại"} value={s.remaining !== null ? fmtMoney(Math.abs(s.remaining), s.currency, true) : "–"}
          tone={s.remaining !== null && s.remaining < 0 ? "bad" : "default"} hint={`Còn phải trả ${fmtMoney(s.outstanding, s.currency, true)}`} />
      </div>

      <FxCard />

      <div className="mb-5 grid gap-4 lg:grid-cols-5">
        <Card title="Phân bổ" className="lg:col-span-2">
          <div className="flex justify-center"><Donut size={190} parts={catRows.map((r) => ({ label: r.c, value: r.v.committed, color: r.color }))}
            center={<><div className="text-xs text-muted-foreground">dự kiến chi</div><div className="font-display text-xl font-semibold">{fmtMoney(s.committed, s.currency, true)}</div></>} /></div>
        </Card>
        <Card title="Theo hạng mục" className="lg:col-span-3">
          <div className="space-y-3">
            {catRows.map((r) => { const over = r.v.estimate > 0 && r.v.committed > r.v.estimate; return (
              <div key={r.c} className="text-sm">
                <div className="mb-1 flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-full" style={{ background: r.color }} /><span className="flex-1">{r.c}</span>
                  {s.total && r.guide !== null && <span className="text-xs text-muted-foreground">gợi ý {Math.round(r.guide * 100)}% · đang {Math.round((100 * r.v.committed) / s.total)}%</span>}</div>
                <Bar value={r.v.paid} max={Math.max(r.v.estimate, r.v.committed)} tone={over ? "bad" : "good"} />
                <div className="mt-0.5 flex justify-between text-xs text-muted-foreground"><span>đã trả {disp(r.v.paid)}</span><span className={over ? "text-red-700" : ""}>{disp(r.v.committed)} / dự toán {disp(r.v.estimate)}</span></div>
              </div>
            ); })}
          </div>
        </Card>
      </div>

      <Card title="Chi tiết hạng mục" action={<span className="text-xs text-muted-foreground">Bấm để sửa & thêm đợt thanh toán</span>}>
        <div className="divide-y">
          {d.budget.map((b) => <ItemRow key={b.id} b={b} open={open === b.id} onToggle={() => setOpen(open === b.id ? null : b.id)} cats={cats} />)}
          {!d.budget.length && <p className="py-6 text-center text-sm text-muted-foreground">Chưa có hạng mục.</p>}
        </div>
      </Card>
    </div>
  );
}

function FxCard() {
  const d = usePlanner(); const fx = d.profile!.fx;
  const [rate, setRate] = useState(fx?.jpyToVnd ?? 0);
  const [date, setDate] = useState(fx?.date ?? todayIso());
  const needs = d.budget.some((b) => b.currency !== d.profile!.displayCurrency) || d.profile!.budgetCurrency !== d.profile!.displayCurrency;
  if (!needs && !fx) return null;
  return (
    <div className="card-soft mb-5 flex flex-wrap items-end gap-3 p-4">
      <div className="mr-auto"><div className="text-sm font-semibold">Tỷ giá quy đổi</div>
        <div className="text-xs text-muted-foreground">{fx ? `1 JPY = ${fx.jpyToVnd} VND (ngày ${fmtDate(fx.date)}, ${fx.source})` : "Chưa có tỷ giá: các khoản khác tiền tệ sẽ không được cộng."}</div></div>
      <Field label="1 JPY = ? VND"><NumberInput value={rate} onChange={setRate} className="input-soft w-28" /></Field>
      <Field label="Ngày tỷ giá"><input type="date" className="input-soft" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
      <button className="btn-ghost" onClick={() => update((x) => ({ ...x, profile: { ...x.profile!, fx: rate > 0 ? { jpyToVnd: rate, date, source: "Nhập tay" } : null } }))}>Lưu</button>
    </div>
  );
}

function ItemRow({ b, open, onToggle, cats }: { b: BudgetItem; open: boolean; onToggle: () => void; cats: string[] }) {
  const d = usePlanner();
  const set = (f: Partial<BudgetItem>) => patch("budget", b.id, f);
  const paid = paidOf(b), out = outstandingOf(b), committed = committedOf(b);
  const vendor = d.vendors.find((v) => v.id === b.vendorId);
  const shown = convert(committed, b.currency, d.profile!.displayCurrency, d.profile!.fx);
  const setPay = (id: string, f: Partial<Payment>) => set({ payments: b.payments.map((p) => (p.id === id ? { ...p, ...f } : p)) });
  return (
    <div className="py-3">
      <button onClick={onToggle} className="flex w-full items-center gap-3 text-left">
        <div className="min-w-0 flex-1"><div className="truncate text-sm font-medium">{b.name}</div>
          <div className="truncate text-xs text-muted-foreground">{b.category !== b.name ? b.category : ""}{vendor ? ` · ${vendor.name}` : ""}{b.contract > 0 ? " · đã có hợp đồng" : ""}</div></div>
        <div className="hidden w-28 shrink-0 sm:block sm:w-40"><Bar value={paid} max={committed} tone={out === 0 && committed > 0 ? "good" : "primary"} /></div>
        <div className="w-28 shrink-0 text-right text-sm tabular-nums">{fmtMoney(committed, b.currency, true)}
          {shown !== null && b.currency !== d.profile!.displayCurrency && <div className="text-xs text-muted-foreground">≈ {fmtMoney(shown, d.profile!.displayCurrency, true)}</div>}
          {out > 0 && <div className="text-xs text-amber-700">nợ {fmtMoney(out, b.currency, true)}</div>}</div>
      </button>
      {open && (
        <div className="mt-3 grid gap-3 rounded-2xl bg-secondary/40 p-4 sm:grid-cols-4">
          <Field label="Tên" className="sm:col-span-2"><input className="input-soft" value={b.name} onChange={(e) => set({ name: e.target.value })} /></Field>
          <Field label="Hạng mục"><select className="input-soft" value={b.category} onChange={(e) => set({ category: e.target.value })}>{[...cats, "Khác"].map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Tiền tệ"><select className="input-soft" value={b.currency} onChange={(e) => set({ currency: e.target.value as Currency })}><option>VND</option><option>JPY</option></select></Field>
          <Field label="Dự toán"><NumberInput value={b.estimate} onChange={(n) => set({ estimate: n })} /></Field>
          <Field label="Giá hợp đồng" hint="Để trống nếu chưa ký"><NumberInput value={b.contract} onChange={(n) => set({ contract: n })} /></Field>
          <Field label="Nhà cung cấp" className="sm:col-span-2"><select className="input-soft" value={b.vendorId ?? ""} onChange={(e) => set({ vendorId: e.target.value || null })}>
            <option value="">—</option>{d.vendors.map((v) => <option key={v.id} value={v.id}>{v.name} ({v.type})</option>)}</select></Field>
          <div className="sm:col-span-4">
            <div className="mb-2 flex items-center justify-between"><span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Đợt thanh toán</span>
              <div className="flex gap-2">{["Đặt cọc", "Đợt 2", "Thanh toán cuối"].map((l) => (
                <button key={l} className="text-xs text-primary" onClick={() => set({ payments: [...b.payments, { id: uid(), label: l, amount: 0, dueDate: "", paidDate: null }] })}>+ {l}</button>))}</div></div>
            <div className="space-y-2">{b.payments.map((p) => (
              <div key={p.id} className="grid grid-cols-2 items-center gap-2 rounded-xl border bg-white p-2 sm:grid-cols-[1fr_1fr_1fr_auto_auto]">
                <input className="input-soft" value={p.label} onChange={(e) => setPay(p.id, { label: e.target.value })} />
                <NumberInput value={p.amount} onChange={(n) => setPay(p.id, { amount: n })} />
                <input type="date" className="input-soft" value={p.dueDate} onChange={(e) => setPay(p.id, { dueDate: e.target.value })} title="Hạn trả" />
                <button className={`btn-ghost text-xs ${p.paidDate ? "border-emerald-300 text-emerald-700" : ""}`} onClick={() => setPay(p.id, { paidDate: p.paidDate ? null : todayIso() })}>
                  <CheckCircle2 size={14} /> {p.paidDate ? `Đã trả ${fmtDate(p.paidDate, { day: "2-digit", month: "2-digit" })}` : "Đánh dấu đã trả"}</button>
                <button aria-label="Xoá đợt" className="text-muted-foreground hover:text-red-700" onClick={() => set({ payments: b.payments.filter((x) => x.id !== p.id) })}><Trash2 size={15} /></button>
              </div>))}
              {!b.payments.length && <p className="text-xs text-muted-foreground">Chưa có đợt thanh toán.</p>}</div>
            {paid > committed && committed > 0 && <div className="mt-2"><Chip tone="bad">Đã trả vượt giá trị hợp đồng</Chip></div>}
          </div>
          <Field label="Ghi chú" className="sm:col-span-4"><textarea className="input-soft" value={b.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
          <div className="text-right sm:col-span-4"><ConfirmButton onConfirm={() => remove("budget", b.id)}>Xoá hạng mục</ConfirmButton></div>
        </div>
      )}
    </div>
  );
}
