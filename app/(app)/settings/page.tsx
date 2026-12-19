"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { Download, RotateCcw, Upload } from "lucide-react";
import { AccountCard } from "@/components/planner/account-ui";
import { Card, ConfirmButton, Field, NumberInput, PageHeader } from "@/components/planner/ui";
import { fmtDate } from "@/lib/planner/logic";
import { exportJson, importJson, resetAll, update, usePlanner } from "@/lib/planner/store";
import type { Ceremony, WeddingProfile } from "@/lib/planner/types";

export default function SettingsPage() {
  const d = usePlanner(); const p = d.profile;
  const file = useRef<HTMLInputElement>(null);
  const [msg, setMsg] = useState("");
  const setP = (f: Partial<WeddingProfile>) => update((x) => ({ ...x, profile: { ...x.profile!, ...f } }));
  const setC = (id: string, f: Partial<Ceremony>) => setP({ ceremonies: p!.ceremonies.map((c) => (c.id === id ? { ...c, ...f } : c)) });
  function download() {
    const blob = new Blob([exportJson()], { type: "application/json" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `wedding-planner-${new Date().toISOString().slice(0, 10)}.json`; a.click();
    URL.revokeObjectURL(a.href);
  }
  return (
    <div>
      <PageHeader title="Cài đặt & sao lưu" desc="Nơi lưu dữ liệu, thông tin đám cưới và sao lưu." />
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {p && d.brief && <Card title="Thông tin đám cưới">
          <p className="mb-3 text-sm text-muted-foreground">Sửa ngày, địa điểm, số khách và ngân sách tại kế hoạch để tránh nhập lại hai lần. Những mục đã chỉnh thủ công được giữ nguyên.</p>
          <Link href="/plan" className="btn-primary">Mở kế hoạch cưới</Link>
        </Card>}
        {p && !d.brief && <Card title="Thông tin đám cưới">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Field label="Cô dâu"><input className="input-soft" value={p.partnerA} onChange={(e) => setP({ partnerA: e.target.value })} /></Field>
            <Field label="Chú rể"><input className="input-soft" value={p.partnerB} onChange={(e) => setP({ partnerB: e.target.value })} /></Field>
            <Field label="Ngày cưới chính" hint="Đổi ngày không tự dời hạn chót các việc đã tạo."><input type="date" className="input-soft" value={p.weddingDate} onChange={(e) => setP({ weddingDate: e.target.value })} /></Field>
            <Field label="Thành phố"><input className="input-soft" value={p.city} onChange={(e) => setP({ city: e.target.value })} /></Field>
            <Field label="Số khách dự kiến"><NumberInput value={p.guestTarget} onChange={(n) => setP({ guestTarget: n })} /></Field>
            <Field label={`Ngân sách (${p.budgetCurrency})`}><NumberInput value={p.budgetTotal} onChange={(n) => setP({ budgetTotal: n })} /></Field>
          </div>
        </Card>}
        {p && <Card title="Các nghi lễ">
          <div className="space-y-3">{p.ceremonies.map((c) => (
            <div key={c.id} className="rounded-xl border bg-white p-3">
              <div className="mb-2 text-sm font-semibold">{c.country === "VN" ? "🇻🇳" : "🇯🇵"} {c.name}</div>
              <div className="grid grid-cols-3 gap-2"><input type="date" aria-label={`Ngày ${c.name}`} className="input-soft py-1 text-xs" value={c.date} onChange={(e) => setC(c.id, { date: e.target.value })} />
                <input type="time" aria-label={`Giờ ${c.name}`} className="input-soft py-1 text-xs" value={c.time} onChange={(e) => setC(c.id, { time: e.target.value })} />
                <input aria-label="Địa điểm" className="input-soft py-1 text-xs" value={c.location} onChange={(e) => setC(c.id, { location: e.target.value })} placeholder="Địa điểm" /></div>
            </div>))}</div>
        </Card>}
        <Card title="Tài khoản & bản lưu" className="lg:col-span-2"><AccountCard /></Card>
        <Card title="Sao lưu">
          <p className="mb-3 text-sm text-muted-foreground">File JSON chứa toàn bộ kế hoạch. Có thể mở lại trên máy khác.{p && ` Tạo ngày ${fmtDate(p.createdAt)}.`}</p>
          <div className="flex flex-wrap gap-2">
            <button className="btn-primary" onClick={download}><Download size={15} /> Tải bản sao lưu</button>
            <button className="btn-ghost" onClick={() => file.current?.click()}><Upload size={15} /> Khôi phục từ file</button>
            <input ref={file} type="file" accept="application/json" className="hidden" onChange={async (e) => {
              const f = e.target.files?.[0]; if (!f) return;
              if (!window.confirm("Thay toàn bộ dữ liệu hiện tại bằng file này?")) return;
              try { importJson(await f.text()); setMsg("Đã khôi phục."); } catch (err) { setMsg((err as Error).message); } }} />
          </div>
          {msg && <p className="mt-2 text-sm">{msg}</p>}
        </Card>
        <Card title="Bắt đầu lại">
          <p className="mb-3 text-sm text-muted-foreground">Xoá toàn bộ dữ liệu trong trình duyệt này. Không hoàn tác được — hãy tải bản sao lưu trước.</p>
          <ConfirmButton className="btn-ghost border-red-300 text-red-700" message="Xoá TOÀN BỘ kế hoạch cưới trong trình duyệt này?" onConfirm={() => resetAll()}><RotateCcw size={15} /> Xoá & bắt đầu lại</ConfirmButton>
        </Card>
      </div>
    </div>
  );
}
