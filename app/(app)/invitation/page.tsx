"use client";
import { Heart } from "lucide-react";
import { Card, Field, PageHeader } from "@/components/planner/ui";
import { fmtDate } from "@/lib/planner/logic";
import { update, usePlanner } from "@/lib/planner/store";
import type { Invitation } from "@/lib/planner/types";

const STYLES: Record<Invitation["style"], { label: string; card: string; accent: string }> = {
  classic: { label: "Cổ điển", card: "bg-[#fbf7f0] border-[#c9a86a]", accent: "text-[#8c6a3f]" },
  floral: { label: "Hoa", card: "bg-gradient-to-b from-[#fff5f3] to-[#f6d5d0] border-[#e8a9a0]", accent: "text-[#8f3f55]" },
  modern: { label: "Hiện đại", card: "bg-[#2f2a26] border-[#2f2a26] text-[#f4eee6]", accent: "text-[#e9c46a]" },
};

export default function InvitationPage() {
  const d = usePlanner(); const inv = d.invitation; const p = d.profile!;
  const set = (f: Partial<Invitation>) => update((x) => ({ ...x, invitation: { ...x.invitation, ...f } }));
  const st = STYLES[inv.style];
  const main = p.ceremonies.find((c) => c.kind === "tiec-vn" || c.kind === "hiroen") ?? p.ceremonies[0];
  return (
    <div>
      <PageHeader eyebrow="Khách" title="Thiệp cưới điện tử" desc="Soạn nội dung và xem trước. Bản công khai có link RSVP riêng cho từng khách sẽ có khi nối server (Supabase)." />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <Card title="Nội dung">
          <div className="space-y-3">
            <div className="flex gap-2">{(Object.keys(STYLES) as Invitation["style"][]).map((k) => <button key={k} onClick={() => set({ style: k })} className={`rounded-full border px-3 py-1 text-sm ${inv.style === k ? "border-primary bg-primary text-primary-foreground" : "bg-white"}`}>{STYLES[k].label}</button>)}</div>
            <Field label="Lời mở đầu"><input className="input-soft" value={inv.headline} onChange={(e) => set({ headline: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Bên nhà gái / cô dâu"><input className="input-soft" value={inv.hostsA} onChange={(e) => set({ hostsA: e.target.value })} /></Field>
              <Field label="Bên nhà trai / chú rể"><input className="input-soft" value={inv.hostsB} onChange={(e) => set({ hostsB: e.target.value })} /></Field>
            </div>
            <Field label="Lời mời"><textarea className="input-soft min-h-[110px]" value={inv.message} onChange={(e) => set({ message: e.target.value })} placeholder="Tới dự buổi tiệc chung vui cùng gia đình chúng tôi…" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Hạn xác nhận (RSVP)"><input type="date" className="input-soft" value={inv.rsvpBy} onChange={(e) => set({ rsvpBy: e.target.value })} /></Field>
              <Field label="Trang phục gợi ý"><input className="input-soft" value={inv.dress} onChange={(e) => set({ dress: e.target.value })} placeholder="Lịch sự, tông pastel…" /></Field>
            </div>
            <p className="text-xs text-muted-foreground">Kinh nghiệm: thiệp song ngữ nếu có khách Nhật; ghi rõ giờ đón khách (thường sớm hơn giờ khai tiệc 30–60 phút) và bản đồ.</p>
          </div>
        </Card>
        <div className="flex items-start justify-center">
          <div className={`relative w-full max-w-sm rounded-[28px] border-2 p-8 text-center shadow-2xl ${st.card}`}>
            <div className={`text-xs uppercase tracking-[0.35em] ${st.accent}`}>{inv.headline || "Trân trọng kính mời"}</div>
            <div className="my-6 font-display text-4xl font-semibold leading-tight">{p.partnerA}<div className={`my-1 text-2xl ${st.accent}`}><Heart className="inline" size={22} /></div>{p.partnerB}</div>
            <p className="whitespace-pre-line text-sm opacity-90">{inv.message || "Tới dự buổi tiệc chung vui cùng gia đình chúng tôi."}</p>
            <div className={`mx-auto my-6 h-px w-24 ${inv.style === "modern" ? "bg-[#e9c46a]" : "bg-current opacity-30"}`} />
            <div className="font-display text-2xl">{fmtDate(main?.date || p.weddingDate, { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</div>
            {main?.time && <div className="text-sm">{main.time}</div>}
            <div className="mt-1 text-sm opacity-80">{main?.location || p.city}</div>
            {(inv.hostsA || inv.hostsB) && <div className="mt-6 grid grid-cols-2 gap-2 text-xs opacity-80"><div><div className="font-semibold">Nhà gái</div>{inv.hostsA}</div><div><div className="font-semibold">Nhà trai</div>{inv.hostsB}</div></div>}
            {inv.dress && <div className="mt-4 text-xs opacity-80">Trang phục: {inv.dress}</div>}
            {inv.rsvpBy && <div className={`mt-6 inline-block rounded-full border px-4 py-1.5 text-xs ${st.accent}`}>Vui lòng xác nhận trước {fmtDate(inv.rsvpBy)}</div>}
          </div>
        </div>
      </div>
    </div>
  );
}
