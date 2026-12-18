"use client";
import { BedDouble, CheckSquare, Plane, Plus, Trash2 } from "lucide-react";
import { Card, Chip, Field, NumberInput, PageHeader, Stat } from "@/components/planner/ui";
import { fmtDate, uid } from "@/lib/planner/logic";
import { update, usePlanner } from "@/lib/planner/store";
import { TRAVEL_TIPS } from "@/lib/planner/templates";
import type { Hotel, Trip } from "@/lib/planner/types";

const AIRPORTS = ["HAN", "SGN", "DAD", "NRT", "HND", "KIX", "NGO", "FUK"];
const TZ: Record<string, string> = { HAN: "UTC+7", SGN: "UTC+7", DAD: "UTC+7", NRT: "UTC+9", HND: "UTC+9", KIX: "UTC+9", NGO: "UTC+9", FUK: "UTC+9" };

export default function TravelPage() {
  const d = usePlanner();
  const setTrip = (id: string, f: Partial<Trip>) => update((x) => ({ ...x, trips: x.trips.map((t) => (t.id === id ? { ...t, ...f } : t)) }));
  const setHotel = (id: string, f: Partial<Hotel>) => update((x) => ({ ...x, hotels: x.hotels.map((t) => (t.id === id ? { ...t, ...f } : t)) }));
  const people = d.trips.reduce((s, t) => s + t.people, 0);
  return (
    <div>
      <PageHeader eyebrow="Hậu cần" title="Di chuyển Nhật – Việt" desc="Lịch bay của từng nhóm (giờ địa phương), đón sân bay và khách sạn. Việt Nam UTC+7, Nhật UTC+9 (chênh 2 giờ)." />
      <div className="mb-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label="Nhóm di chuyển" value={d.trips.length} />
        <Stat label="Số người" value={people} />
        <Stat label="Đã đặt vé" value={d.trips.filter((t) => t.status !== "planning").length} tone="good" />
        <Stat label="Cần đón sân bay" value={d.trips.filter((t) => t.pickup).length} tone="warn" />
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card title="Chuyến bay" className="lg:col-span-2" action={<button className="btn-primary" onClick={() => update((x) => ({ ...x, trips: [...x.trips, { id: uid(), who: "Nhóm mới", people: 1, from: "HAN", to: "NRT", flight: "", depart: "", arrive: "", pickup: true, status: "planning", notes: "" }] }))}><Plus size={15} /> Thêm</button>}>
          <div className="space-y-3">{d.trips.map((t) => (
            <div key={t.id} className="rounded-2xl border bg-white p-3">
              <div className="flex items-center gap-3">
                <input className="min-w-0 flex-1 bg-transparent font-semibold outline-none" value={t.who} onChange={(e) => setTrip(t.id, { who: e.target.value })} />
                <select className="input-soft w-auto py-1 text-xs" value={t.status} onChange={(e) => setTrip(t.id, { status: e.target.value as Trip["status"] })}><option value="planning">Đang lên kế hoạch</option><option value="booked">Đã đặt vé</option><option value="done">Đã đến</option></select>
                <button aria-label="Xoá" onClick={() => update((x) => ({ ...x, trips: x.trips.filter((y) => y.id !== t.id) }))} className="text-muted-foreground hover:text-red-700"><Trash2 size={15} /></button>
              </div>
              <div className="my-3 flex items-center gap-3">
                <div className="text-center"><select className="bg-transparent font-display text-2xl font-semibold outline-none" value={t.from} onChange={(e) => setTrip(t.id, { from: e.target.value })}>{AIRPORTS.map((a) => <option key={a}>{a}</option>)}</select><div className="text-xs text-muted-foreground">{TZ[t.from]}</div></div>
                <div className="relative h-px flex-1 bg-border"><Plane size={16} className="absolute -top-2 left-1/2 -translate-x-1/2 rotate-45 bg-white text-primary" /></div>
                <div className="text-center"><select className="bg-transparent font-display text-2xl font-semibold outline-none" value={t.to} onChange={(e) => setTrip(t.id, { to: e.target.value })}>{AIRPORTS.map((a) => <option key={a}>{a}</option>)}</select><div className="text-xs text-muted-foreground">{TZ[t.to]}</div></div>
              </div>
              <div className="grid grid-cols-1 gap-2 text-xs sm:grid-cols-5">
                <Field label="Số người"><NumberInput value={t.people} min={1} onChange={(n) => setTrip(t.id, { people: Math.max(1, n) })} /></Field>
                <Field label="Chuyến bay"><input className="input-soft" value={t.flight} onChange={(e) => setTrip(t.id, { flight: e.target.value })} placeholder="VN300…" /></Field>
                <Field label={`Cất cánh (${TZ[t.from]})`}><input type="datetime-local" className="input-soft" value={t.depart} onChange={(e) => setTrip(t.id, { depart: e.target.value })} /></Field>
                <Field label={`Hạ cánh (${TZ[t.to]})`}><input type="datetime-local" className="input-soft" value={t.arrive} onChange={(e) => setTrip(t.id, { arrive: e.target.value })} /></Field>
                <label className="flex items-center gap-2 self-end pb-2"><input type="checkbox" checked={t.pickup} onChange={(e) => setTrip(t.id, { pickup: e.target.checked })} /> Cần đón</label>
              </div>
              {t.arrive && <div className="mt-1 text-xs text-muted-foreground">Đến {t.to}: {fmtDate(t.arrive, { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} giờ địa phương {t.pickup && <Chip tone="warn">cần xe đón</Chip>}</div>}
            </div>))}
            {!d.trips.length && <p className="text-sm text-muted-foreground">Chưa có chuyến bay. Kinh nghiệm: đặt vé 3–4 tháng trước, tránh Tết, Obon, Golden Week.</p>}
          </div>
        </Card>
        <div className="space-y-4">
          <Card title="Chuẩn bị trước khi bay"><ul className="space-y-1.5 text-sm">{TRAVEL_TIPS.map((t) => <li key={t} className="flex items-center gap-2"><CheckSquare size={14} className="text-accent" /> {t}</li>)}</ul></Card>
          <Card title="Khách sạn" action={<button aria-label="Thêm khách sạn" className="btn-ghost text-xs" onClick={() => update((x) => ({ ...x, hotels: [...x.hotels, { id: uid(), name: "Khách sạn", city: "", checkIn: "", checkOut: "", rooms: 1, guests: "", booked: false }] }))}><Plus size={14} /></button>}>
            <div className="space-y-3">{d.hotels.map((h) => (
              <div key={h.id} className="rounded-xl border bg-white p-3 text-xs">
                <div className="flex items-center gap-2"><BedDouble size={15} className="text-primary" /><input className="flex-1 bg-transparent text-sm font-semibold outline-none" value={h.name} onChange={(e) => setHotel(h.id, { name: e.target.value })} />
                  <button aria-label="Xoá" onClick={() => update((x) => ({ ...x, hotels: x.hotels.filter((y) => y.id !== h.id) }))}><Trash2 size={13} /></button></div>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input aria-label="Thành phố" className="input-soft py-1" value={h.city} onChange={(e) => setHotel(h.id, { city: e.target.value })} placeholder="Thành phố" />
                  <NumberInput value={h.rooms} onChange={(n) => setHotel(h.id, { rooms: n })} className="input-soft py-1" placeholder="Số phòng" />
                  <input type="date" className="input-soft py-1" value={h.checkIn} onChange={(e) => setHotel(h.id, { checkIn: e.target.value })} />
                  <input type="date" className="input-soft py-1" value={h.checkOut} onChange={(e) => setHotel(h.id, { checkOut: e.target.value })} />
                  <input aria-label="Ai ở" className="input-soft col-span-2 py-1" value={h.guests} onChange={(e) => setHotel(h.id, { guests: e.target.value })} placeholder="Ai ở" />
                </div>
                <label className="mt-2 flex items-center gap-2"><input type="checkbox" checked={h.booked} onChange={(e) => setHotel(h.id, { booked: e.target.checked })} /> Đã đặt</label>
              </div>))}</div>
          </Card>
        </div>
      </div>
    </div>
  );
}
