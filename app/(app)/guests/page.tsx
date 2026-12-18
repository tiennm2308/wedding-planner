"use client";
import { useState } from "react";
import { Armchair, Plus, Search, UserPlus, Users } from "lucide-react";
import { Bar, Card, Chip, ConfirmButton, Empty, Field, NumberInput, PageHeader, Stat } from "@/components/planner/ui";
import { rsvpStats, tableLoad, uid } from "@/lib/planner/logic";
import { patch, remove, update, upsert, usePlanner } from "@/lib/planner/store";
import type { Guest, Side } from "@/lib/planner/types";

const SIDE: Record<Side, string> = { bride: "Nhà gái", groom: "Nhà trai", both: "Chung" };
const GROUPS = ["Họ hàng", "Bạn bè", "Đồng nghiệp", "Hàng xóm", "Khác"];
const RSVP = { pending: { label: "Chờ", tone: "default" }, yes: { label: "Tham dự", tone: "good" }, no: { label: "Không đến", tone: "bad" } } as const;

const newGuest = (name = ""): Guest => ({ id: uid(), name, side: "bride", group: "Bạn bè", country: "VN", partySize: 1, rsvp: "pending", phone: "",
  dietary: "", tableId: null, invited: true, giftAmount: 0, giftCurrency: "VND", thanked: false, notes: "" });

export default function GuestsPage() {
  const d = usePlanner();
  const [tab, setTab] = useState<"list" | "seating">("list");
  const st = rsvpStats(d.guests);
  const target = d.profile?.guestTarget ?? 0;
  return (
    <div>
      <PageHeader eyebrow="Con người" title="Khách mời" desc="Danh sách theo nhà trai/nhà gái, RSVP và sơ đồ bàn tiệc. Số người tính theo số người đi cùng."
        actions={<div className="flex rounded-xl border bg-white p-0.5 text-sm">{([["list", "Danh sách & RSVP"], ["seating", "Sơ đồ bàn"]] as const).map(([k, l]) => (
          <button key={k} onClick={() => setTab(k)} className={`rounded-lg px-3 py-1.5 ${tab === k ? "bg-primary text-primary-foreground" : ""}`}>{l}</button>))}</div>} />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
        <Stat label="Đã mời" value={st.invitedPeople} hint={target ? `mục tiêu ${target}` : `${st.entries} lượt khách`} />
        <Stat label="Tham dự" value={st.yes} tone="good" />
        <Stat label="Chờ trả lời" value={st.pending} tone={st.pending ? "warn" : "default"} />
        <Stat label="Nhà gái / trai" value={`${st.bride} / ${st.groom}`} />
        <Stat label="Khách 🇻🇳 / 🇯🇵" value={`${st.vn} / ${st.jp}`} />
      </div>
      {tab === "list" ? <GuestList /> : <Seating />}
    </div>
  );
}

function GuestList() {
  const d = usePlanner();
  const [q, setQ] = useState(""); const [side, setSide] = useState(""); const [rsvp, setRsvp] = useState("");
  const [bulk, setBulk] = useState(""); const [open, setOpen] = useState<string | null>(null);
  const shown = d.guests.filter((g) => (!q || g.name.toLowerCase().includes(q.toLowerCase())) && (!side || g.side === side) && (!rsvp || g.rsvp === rsvp));
  function addBulk() {
    // One guest per line: "Tên, nhà gái|nhà trai, VN|JP, số người"
    const rows = bulk.split("\n").map((l) => l.trim()).filter(Boolean).map((l) => {
      const [name, s = "", c = "", n = "1"] = l.split(",").map((x) => x.trim());
      const g = newGuest(name);
      if (/trai|groom/i.test(s)) g.side = "groom"; else if (/chung|both/i.test(s)) g.side = "both";
      if (/jp|nhật/i.test(c)) g.country = "JP";
      g.partySize = Math.max(1, parseInt(n) || 1);
      return g;
    });
    update((x) => ({ ...x, guests: [...x.guests, ...rows] })); setBulk("");
  }
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <Card className="lg:col-span-2" title="Danh sách" action={<button className="btn-primary" onClick={() => { const g = newGuest("Khách mới"); upsert("guests", g); setOpen(g.id); }}><UserPlus size={15} /> Thêm</button>}>
        <div className="mb-3 grid gap-2 sm:grid-cols-[1fr_auto_auto]">
          <div className="relative"><Search size={15} className="absolute left-3 top-2.5 text-muted-foreground" /><input aria-label="Tìm khách theo tên" type="search" className="input-soft pl-8" placeholder="Tìm tên…" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <select aria-label="Lọc theo bên" className="input-soft" value={side} onChange={(e) => setSide(e.target.value)}><option value="">Mọi bên</option>{Object.entries(SIDE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
          <select aria-label="Lọc theo RSVP" className="input-soft" value={rsvp} onChange={(e) => setRsvp(e.target.value)}><option value="">Mọi RSVP</option>{Object.entries(RSVP).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select>
        </div>
        {shown.length ? <div className="divide-y">{shown.map((g) => (
          <div key={g.id} className="py-2.5">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              <button onClick={() => setOpen(open === g.id ? null : g.id)} className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{(g.name || "?").trim().charAt(0).toUpperCase()}</button>
              <button onClick={() => setOpen(open === g.id ? null : g.id)} className="min-w-[9rem] flex-1 text-left"><div className="truncate text-sm font-medium">{g.name || "(chưa có tên)"} {g.partySize > 1 && <span className="text-muted-foreground">+{g.partySize - 1}</span>}</div>
                <div className="text-xs text-muted-foreground">{SIDE[g.side]} · {g.group} · {g.country === "VN" ? "🇻🇳" : "🇯🇵"}{g.tableId ? ` · ${d.tables.find((t) => t.id === g.tableId)?.name ?? ""}` : ""}{g.dietary ? ` · ${g.dietary}` : ""}</div></button>
              <div className="ml-12 flex shrink-0 gap-1 sm:ml-0">{(Object.keys(RSVP) as Guest["rsvp"][]).map((k) => (
                <button key={k} onClick={() => patch("guests", g.id, { rsvp: k })} className={`rounded-lg px-2 py-1 text-xs ${g.rsvp === k ? (k === "yes" ? "bg-emerald-600 text-white" : k === "no" ? "bg-red-600 text-white" : "bg-muted-foreground text-white") : "bg-muted"}`}>{RSVP[k].label}</button>))}</div>
            </div>
            {open === g.id && <GuestEditor g={g} />}
          </div>))}</div>
          : <Empty icon={<Users />} title="Chưa có khách">Thêm từng người, hoặc dán nhanh nhiều dòng ở khung bên cạnh.</Empty>}
      </Card>
      <div className="space-y-4">
        <Card title="Thêm nhanh nhiều khách">
          <p className="mb-2 text-xs text-muted-foreground">Mỗi dòng: <code>Tên, nhà gái/nhà trai, VN/JP, số người</code></p>
          <textarea aria-label="Dán danh sách khách, mỗi dòng một khách" className="input-soft min-h-[140px] font-mono text-xs" value={bulk} onChange={(e) => setBulk(e.target.value)} placeholder={"Gia đình chú Ba, nhà trai, VN, 4\nTanaka-san, nhà gái, JP, 2"} />
          <button className="btn-primary mt-2 w-full" disabled={!bulk.trim()} onClick={addBulk}><Plus size={15} /> Thêm {bulk.split("\n").filter((l) => l.trim()).length || ""} khách</button>
        </Card>
        <Card title="Mẹo từ kinh nghiệm">
          <ul className="list-disc space-y-1 pl-4 text-xs text-muted-foreground">
            <li>Thường 10–15% khách đã nhận lời vẫn vắng mặt; khách mời nhưng chưa trả lời nên gọi nhắc 2 tuần trước.</li>
            <li>Báo số bàn chốt cho nhà hàng 7–10 ngày trước, đặt thêm 1 bàn dự phòng có thể huỷ.</li>
            <li>Khách Nhật quen phong bì tiền mừng (ご祝儀) và quà đáp lễ (引き出物); ghi chú lại để cảm ơn đúng cách.</li>
          </ul>
        </Card>
      </div>
    </div>
  );
}

function GuestEditor({ g }: { g: Guest }) {
  const set = (f: Partial<Guest>) => patch("guests", g.id, f);
  return (
    <div className="mt-3 grid gap-3 rounded-2xl bg-secondary/40 p-4 sm:grid-cols-3">
      <Field label="Tên" className="sm:col-span-2"><input className="input-soft" value={g.name} onChange={(e) => set({ name: e.target.value })} /></Field>
      <Field label="Số người"><NumberInput value={g.partySize} min={1} onChange={(n) => set({ partySize: Math.max(1, n) })} /></Field>
      <Field label="Bên"><select className="input-soft" value={g.side} onChange={(e) => set({ side: e.target.value as Side })}>{Object.entries(SIDE).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
      <Field label="Nhóm"><select className="input-soft" value={g.group} onChange={(e) => set({ group: e.target.value })}>{GROUPS.map((x) => <option key={x}>{x}</option>)}</select></Field>
      <Field label="Quốc gia"><select className="input-soft" value={g.country} onChange={(e) => set({ country: e.target.value as Guest["country"] })}><option value="VN">Việt Nam</option><option value="JP">Nhật Bản</option></select></Field>
      <Field label="Liên hệ"><input className="input-soft" value={g.phone} onChange={(e) => set({ phone: e.target.value })} /></Field>
      <Field label="Ăn uống / dị ứng"><input className="input-soft" value={g.dietary} onChange={(e) => set({ dietary: e.target.value })} placeholder="Chay, không hải sản…" /></Field>
      <label className="flex items-center gap-2 self-end pb-2 text-sm"><input type="checkbox" checked={g.invited} onChange={(e) => set({ invited: e.target.checked })} /> Đã gửi thiệp</label>
      <Field label="Ghi chú" className="sm:col-span-3"><input className="input-soft" value={g.notes} onChange={(e) => set({ notes: e.target.value })} /></Field>
      <div className="text-right sm:col-span-3"><ConfirmButton onConfirm={() => remove("guests", g.id)}>Xoá khách</ConfirmButton></div>
    </div>
  );
}

function Seating() {
  const d = usePlanner();
  const loads = tableLoad(d.tables, d.guests);
  const unseated = d.guests.filter((g) => !g.tableId && g.rsvp !== "no");
  const [pick, setPick] = useState<string | null>(null);
  function addTables(n: number, cap: number) {
    const base = d.tables.length;
    update((x) => ({ ...x, tables: [...x.tables, ...Array.from({ length: n }, (_, i) => ({ id: uid(), name: `Bàn ${base + i + 1}`, capacity: cap, event: "Tiệc cưới" }))] }));
  }
  const seat = (tableId: string) => { if (pick) { patch("guests", pick, { tableId }); setPick(null); } };
  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-4">
      <Card title="Chưa xếp chỗ" className="lg:col-span-1">
        <p className="mb-2 text-xs text-muted-foreground">Chọn một khách rồi bấm vào bàn để xếp.</p>
        <div className="max-h-[60vh] space-y-1 overflow-y-auto">
          {unseated.map((g) => (
            <button key={g.id} onClick={() => setPick(pick === g.id ? null : g.id)} className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-sm ${pick === g.id ? "border-primary bg-primary/10" : "bg-white"}`}>
              <span className="truncate">{g.name}</span><span className="text-xs text-muted-foreground">{g.partySize}👤 {g.country === "JP" ? "🇯🇵" : ""}</span></button>))}
          {!unseated.length && <p className="text-xs text-muted-foreground">Mọi khách đã có chỗ.</p>}
        </div>
      </Card>
      <div className="space-y-3 lg:col-span-3">
        <div className="flex flex-wrap gap-2">
          <button className="btn-ghost" onClick={() => addTables(1, 10)}><Plus size={15} /> 1 bàn (10)</button>
          <button className="btn-ghost" onClick={() => addTables(5, 10)}><Plus size={15} /> 5 bàn (10)</button>
          {pick && <Chip tone="primary">Đang xếp: {d.guests.find((g) => g.id === pick)?.name}</Chip>}
        </div>
        {loads.length ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {loads.map(({ table, guests, people, over }) => (
              <div key={table.id} onClick={() => seat(table.id)} className={`card-soft cursor-pointer p-4 transition ${pick ? "hover:ring-2 hover:ring-primary" : ""} ${over ? "ring-2 ring-red-400" : ""}`}>
                <div className="mb-2 flex items-center gap-2">
                  <input className="w-full bg-transparent font-display text-lg font-semibold outline-none" value={table.name} onClick={(e) => e.stopPropagation()} onChange={(e) => patch("tables", table.id, { name: e.target.value })} />
                  <Chip tone={over ? "bad" : people === table.capacity ? "good" : "default"}>{people}/{table.capacity}</Chip>
                </div>
                <div className="relative mx-auto my-2 grid h-28 w-28 place-items-center rounded-full border-2 border-dashed border-accent/60 bg-accent/10">
                  <Armchair className="text-accent" />
                  {Array.from({ length: table.capacity }).map((_, i) => { const a = (2 * Math.PI * i) / table.capacity; return (
                    <span key={i} className={`absolute h-3.5 w-3.5 rounded-full ${i < people ? "bg-primary" : "bg-muted-foreground/25"}`} style={{ left: `calc(50% + ${Math.cos(a) * 62}px - 7px)`, top: `calc(50% + ${Math.sin(a) * 62}px - 7px)` }} />); })}
                </div>
                <Bar value={people} max={table.capacity} tone={over ? "bad" : "primary"} className="mt-4" />
                <ul className="mt-2 space-y-0.5 text-xs">{guests.map((g) => (
                  <li key={g.id} className="flex justify-between"><span className="truncate">{g.name}{g.partySize > 1 ? ` (+${g.partySize - 1})` : ""}</span>
                    <button className="text-muted-foreground hover:text-red-700" onClick={(e) => { e.stopPropagation(); patch("guests", g.id, { tableId: null }); }}>bỏ</button></li>))}</ul>
                <div className="mt-2 flex justify-between text-xs text-muted-foreground" onClick={(e) => e.stopPropagation()}>
                  <span>Sức chứa <input type="number" className="w-10 rounded border bg-white px-1" value={table.capacity} onChange={(e) => patch("tables", table.id, { capacity: Math.max(1, +e.target.value || 1) })} /></span>
                  <ConfirmButton onConfirm={() => { update((x) => ({ ...x, guests: x.guests.map((g) => (g.tableId === table.id ? { ...g, tableId: null } : g)) })); remove("tables", table.id); }}>xoá bàn</ConfirmButton>
                </div>
              </div>))}
          </div>
        ) : <Empty icon={<Armchair />} title="Chưa có bàn">Tạo bàn rồi xếp khách. Kinh nghiệm: họ hàng gần sân khấu, khách Nhật ngồi cùng nhau và có người hỗ trợ ngôn ngữ.</Empty>}
      </div>
    </div>
  );
}
