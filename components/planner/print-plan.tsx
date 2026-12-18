"use client";
// Printable plan (A4). The browser's "Save as PDF" turns it into the PDF: no PDF library, so
// Vietnamese and Japanese text render with the site's own fonts.
import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePlanner, useHydrated } from "@/lib/planner/store";
import { COURSES, NEEDS, STYLES, VIEWS, isVenueNeed } from "@/lib/planner/market";
import { menuTotals } from "@/lib/planner/menu";
import { needDeadline } from "@/lib/planner/generate";
import { itemAmount, optionsFor, planTotals, sortedItems, vendorPrice } from "@/lib/planner/plan-view";
import { SEGMENT_LABEL } from "@/lib/planner/pricing";
import { countdown, fmtDate, fmtMoney, todayIso } from "@/lib/planner/logic";
import { PHASES } from "@/lib/planner/templates";
import type { PlannerData } from "@/lib/planner/types";
import { Logo } from "./logo";

const CSS = `
@page { size: A4; margin: 16mm 14mm 18mm; @bottom-center { content: "Trang " counter(page) " / " counter(pages); font: 8.5pt var(--font-body), sans-serif; color: #8a7f78; } }
@page :first { @bottom-center { content: none; } }
.pp { --ink:#2b2321; --muted:#7d716b; --line:#e8dfd8; --rose:#8f3f55; --gold:#b8935a; color:var(--ink); font-size:10pt; line-height:1.5; }
.pp-sheet { background:#fff; width:210mm; margin:0 auto 10mm; padding:16mm 14mm 18mm; box-shadow:0 10px 30px -12px rgba(60,30,40,.25); }
.pp h1,.pp h2,.pp h3 { font-family: var(--font-display), Georgia, serif; color:var(--ink); }
.pp h2 { font-size:19pt; font-weight:600; margin:0 0 3mm; padding-bottom:2mm; border-bottom:1.5pt solid var(--gold); break-after:avoid; }
.pp h3 { font-size:12.5pt; font-weight:600; margin:5mm 0 2mm; break-after:avoid; }
.pp section { margin-top:9mm; }
.pp .break { break-before:page; margin-top:0; }
.pp .muted { color:var(--muted); }
.pp table { width:100%; border-collapse:collapse; font-size:9pt; }
.pp th { text-align:left; font-weight:600; color:var(--muted); font-size:8pt; text-transform:uppercase; letter-spacing:.04em; border-bottom:1pt solid var(--ink); padding:1.6mm 2mm; }
.pp td { border-bottom:.5pt solid var(--line); padding:1.8mm 2mm; vertical-align:top; }
.pp tr { break-inside:avoid; }
.pp .num { text-align:right; font-variant-numeric:tabular-nums; white-space:nowrap; }
.pp tfoot td { border-top:1pt solid var(--ink); border-bottom:none; font-weight:700; }
.pp .cover { min-height:250mm; display:flex; flex-direction:column; justify-content:space-between; }
.pp .kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:3mm; }
.pp .kpi { border:.5pt solid var(--line); border-radius:3mm; padding:3mm; }
.pp .kpi b { display:block; font-family: var(--font-display), Georgia, serif; font-size:16pt; }
.pp .tag { display:inline-block; border:.5pt solid var(--line); border-radius:10mm; padding:0 2mm; font-size:7.5pt; color:var(--muted); }
.pp .opt { display:grid; grid-template-columns:6mm 1fr auto; gap:2mm; padding:1.3mm 0; border-bottom:.5pt dashed var(--line); font-size:8.6pt; break-inside:avoid; }
.pp .chosen { color:#1f7a4d; font-weight:600; }
.pp .photos { display:grid; grid-template-columns:repeat(4,1fr); gap:3mm; }
.pp .photos img { width:100%; aspect-ratio:4/5; object-fit:cover; border-radius:2mm; }
.pp .check { display:inline-block; width:3.2mm; height:3.2mm; border:.8pt solid var(--ink); border-radius:.6mm; vertical-align:-.4mm; }
@media print {
  html, body { background:#fff !important; }
  .no-print { display:none !important; }
  .pp-sheet { width:auto; margin:0; padding:0; box-shadow:none; }
  .pp-sheet + .pp-sheet { break-before:page; }
}
`;

export function PrintPlan() {
  const d = usePlanner();
  const hydrated = useHydrated();
  const printed = useRef(false);

  useEffect(() => {
    if (!hydrated || !d.brief || printed.current) return;
    printed.current = true;
    const imgs = [...document.querySelectorAll<HTMLImageElement>(".pp img")];
    const ready = Promise.all([document.fonts.ready, ...imgs.map((i) => (i.complete ? null : new Promise((r) => { i.onload = i.onerror = r; })))]);
    const timer = setTimeout(() => window.print(), 6000); // print anyway if an image hangs
    ready.then(() => { clearTimeout(timer); setTimeout(() => window.print(), 300); });
    return () => clearTimeout(timer);
  }, [hydrated, d.brief]);

  if (!hydrated) return null;
  if (!d.profile || !d.brief) {
    return <main className="grid min-h-screen place-items-center p-6 text-center"><div><p className="mb-3">Chưa có kế hoạch để in.</p><Link className="btn-primary" href="/plan">Tạo kế hoạch</Link></div></main>;
  }
  return (
    <main className="min-h-screen bg-[#efe9e4] py-6 print:bg-white print:py-0">
      <style>{CSS}</style>
      <div className="no-print mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 px-2">
        <Link href="/plan" className="btn-ghost">← Quay lại kế hoạch</Link>
        <span className="text-xs text-muted-foreground">Trong hộp thoại in, chọn <b>Lưu dưới dạng PDF</b> · khổ A4 · bật &quot;Đồ hoạ nền&quot;.</span>
        <button className="btn-primary" onClick={() => window.print()}>In / Lưu PDF</button>
      </div>
      <Document d={d} />
    </main>
  );
}

function Document({ d }: { d: PlannerData }) {
  const p = d.profile!, b = d.brief!;
  const cur = b.currency;
  const today = todayIso(p.timezone);
  const t = planTotals(d, cur);
  const rows = sortedItems(d, cur);
  const included = rows.filter((r) => r.included !== false);
  const excluded = rows.filter((r) => r.included === false);
  const style = STYLES.find((s) => s.key === b.style);
  const cd = countdown(p.weddingDate, new Date(), p.timezone);
  const where = [b.country !== "JP" && b.cityVN, b.country !== "VN" && b.cityJP].filter(Boolean).join(" · ");
  const longDate = (iso: string) => new Intl.DateTimeFormat("vi-VN", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(new Date(iso + "T00:00:00"));
  const contingency = d.budget.find((x) => x.need === "contingency");
  const picked = Object.entries(d.suggestions?.picked ?? {}).map(([topic, id]) => d.suggestions?.photos[topic]?.find((o) => o.id === id)).filter(Boolean);
  const phases = PHASES.map((ph) => ({ ph, tasks: d.tasks.filter((x) => x.phase === ph.key).sort((a, c) => a.dueDate.localeCompare(c.dueDate)) })).filter((x) => x.tasks.length);

  return (
    <div className="pp">
      {/* ------------------------------------------------ cover */}
      <div className="pp-sheet">
        <div className="cover">
          <div className="flex items-center gap-3"><Logo size={40} /><span className="font-display text-lg" style={{ color: "var(--gold)" }}>Wedding Planner</span></div>
          <div>
            <div className="muted" style={{ letterSpacing: ".3em", fontSize: "9pt", textTransform: "uppercase" }}>Kế hoạch cưới</div>
            <h1 style={{ fontSize: "40pt", lineHeight: 1.1, margin: "4mm 0", fontWeight: 600 }}>{p.partnerA} <span style={{ color: "var(--gold)" }}>&</span> {p.partnerB}</h1>
            <div style={{ fontSize: "13pt" }}>{b.dateFlexible ? `Tháng ${b.date.slice(5, 7)}/${b.date.slice(0, 4)} (chưa chốt ngày)` : longDate(p.weddingDate)}</div>
            <div className="muted" style={{ fontSize: "11pt" }}>{where} · {b.guestsBride + b.guestsGroom} khách · {style?.label}{(b.views ?? []).length ? ` · ${VIEWS.filter((x) => b.views!.includes(x.key)).map((x) => x.label).join(", ")}` : ""}</div>
            <div className="mt-6 flex h-6 w-72 overflow-hidden rounded">{d.concept.palette.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</div>
          </div>
          <div className="kpis">
            <div className="kpi"><span className="muted">Còn lại</span><b>{cd.past ? "—" : `${cd.days} ngày`}</b></div>
            <div className="kpi"><span className="muted">Tổng dự kiến</span><b>{fmtMoney(t.included, cur, true)}</b></div>
            <div className="kpi"><span className="muted">Ngân sách</span><b>{b.budget > 0 ? fmtMoney(b.budget, cur, true) : "—"}</b></div>
            <div className="kpi"><span className="muted">Việc cần làm</span><b>{d.tasks.filter((x) => x.status !== "done").length}</b></div>
          </div>
          <div className="muted" style={{ fontSize: "8.5pt" }}>Lập ngày {fmtDate(today)} · Giá là mức tham khảo/ước tính, cần xác nhận bằng báo giá.</div>
        </div>
      </div>

      {/* ------------------------------------------------ budget & vendors */}
      <div className="pp-sheet">
        <section style={{ marginTop: 0 }}>
          <h2>1. Ngân sách & nhà cung cấp</h2>
          <table>
            <thead><tr><th style={{ width: "4%" }}>#</th><th>Hạng mục</th><th>Bên làm / liên hệ</th><th>Đặt trước</th><th className="num">Số tiền</th></tr></thead>
            <tbody>
              {included.map((r, i) => {
                const need = NEEDS.find((n) => n.key === r.need);
                const v = d.vendors.find((x) => x.id === r.vendorId);
                const { amount, basis } = itemAmount(r, d.vendors);
                return (
                  <tr key={r.id}>
                    <td className="muted">{i + 1}</td>
                    <td><b>{r.name}</b><div className="muted" style={{ fontSize: "8pt" }}>{r.category}</div></td>
                    <td>{v ? <><span className="chosen">{v.name}</span>{v.phone && <div style={{ fontSize: "8pt" }}>{v.phone}</div>}</> : <span className="muted">Chưa chọn · {need?.who}</span>}</td>
                    <td style={{ whiteSpace: "nowrap" }}>{need ? fmtDate(needDeadline(need, p.weddingDate, today)) : ""}</td>
                    <td className="num">{fmtMoney(amount, r.currency)}<div className="muted" style={{ fontSize: "7.5pt" }}>{basis === "contract" ? "hợp đồng" : basis === "menu" ? "theo thực đơn" : basis === "vendor" ? (v && v.quote > 0 ? "báo giá" : "ước tính") : "bình quân"}</div></td>
                  </tr>
                );
              })}
              {contingency && contingency.included !== false && (
                <tr><td /><td><b>{contingency.name}</b></td><td className="muted">{contingency.notes}</td><td /><td className="num">{fmtMoney(contingency.estimate, contingency.currency)}</td></tr>
              )}
            </tbody>
            <tfoot><tr><td /><td colSpan={3}>Tổng (quy đổi {cur}{p.fx ? `, 1 JPY = ${p.fx.jpyToVnd} VND` : ""})</td><td className="num">{fmtMoney(t.included, cur)}</td></tr></tfoot>
          </table>
          {b.budget > 0 && <p className="mt-2" style={{ fontSize: "9pt" }}>So với ngân sách {fmtMoney(b.budget, cur)}: <b>{t.included > b.budget ? `vượt ${fmtMoney(t.included - b.budget, cur)}` : `còn dư ${fmtMoney(b.budget - t.included, cur)}`}</b>.</p>}
          {excluded.length > 0 && <p className="muted" style={{ fontSize: "8.5pt" }}>Không tính vào tổng: {excluded.map((r) => r.name).join(", ")}.</p>}
        </section>

        {included.filter((r) => isVenueNeed(r.need) && r.menu?.enabled).map((r) => {
          const m = r.menu!, mt = menuTotals(m), c = COURSES.find((x) => x.id === m.courseId);
          const v = d.vendors.find((x) => x.id === r.vendorId);
          return (
            <section key={`menu-${r.id}`} style={{ breakInside: "avoid" }}>
              <h2>Thực đơn & đồ uống · {r.name}</h2>
              <p style={{ marginTop: 0 }}>{v ? <b>{v.name}</b> : <span className="muted">Chưa chọn nhà hàng</span>} · Set <b>{c?.label}</b>: {fmtMoney(m.coursePrice, r.currency)} / {c?.per === "table" ? "bàn 10 người" : "khách"} × {m.units}</p>
              {c && <p className="muted" style={{ fontSize: "8.5pt" }}>{c.dishes.join(" · ")}</p>}
              <table>
                <thead><tr><th>Đồ uống</th><th className="num">Đơn giá</th><th className="num">Số lượng</th><th className="num">Thành tiền</th></tr></thead>
                <tbody>{m.drinks.filter((x) => x.qty > 0).map((x) => <tr key={x.id}><td>{x.label}</td><td className="num">{fmtMoney(x.price, r.currency)}</td><td className="num">{x.qty} {x.unit}</td><td className="num">{fmtMoney(x.price * x.qty, r.currency)}</td></tr>)}</tbody>
              </table>
              <table style={{ width: "60%", marginLeft: "auto", marginTop: "2mm" }}>
                <tbody>
                  <tr><td>Món ăn</td><td className="num">{fmtMoney(mt.food, r.currency)}</td></tr>
                  <tr><td>Đồ uống</td><td className="num">{fmtMoney(mt.drinks, r.currency)}</td></tr>
                  <tr><td>Phí phục vụ + thuế ({m.servicePct}%)</td><td className="num">{fmtMoney(mt.fee, r.currency)}</td></tr>
                </tbody>
                <tfoot><tr><td>Tổng tiệc</td><td className="num">{fmtMoney(mt.total, r.currency)}</td></tr></tfoot>
              </table>
            </section>
          );
        })}

        <section>
          <h2>2. Phương án nhà cung cấp</h2>
          <p className="muted" style={{ fontSize: "8.5pt", marginTop: 0 }}>Tối đa 10 phương án mỗi mục, giá cao → thấp. Giá &quot;ước tính&quot; theo phân khúc (hạng sao, thương hiệu, vị trí), chưa phải báo giá.</p>
          {included.map((r) => {
            const opts = optionsFor(d.vendors, r.need);
            if (!opts.length) return null;
            return (
              <div key={r.id} style={{ breakInside: "avoid-page" }}>
                <h3>{r.name}</h3>
                {opts.map((v, i) => (
                  <div className="opt" key={v.id}>
                    <span className={v.id === r.vendorId ? "chosen" : "muted"}>{v.id === r.vendorId ? "✓" : i + 1}</span>
                    <span><span className={v.id === r.vendorId ? "chosen" : ""}>{v.name}</span>{v.stars ? <span style={{ color: "#b7791f" }}> {"★".repeat(Math.min(5, v.stars))}</span> : null}{v.rating ? <span className="muted"> · bạn chấm {v.rating}/5</span> : null}{v.segment && <> <span className="tag">{SEGMENT_LABEL[v.segment]}</span></>}{v.views?.map((k) => <span key={k}> <span className="tag">{VIEWS.find((x) => x.key === k)?.label}</span></span>)}
                      <span className="muted"> · {[v.phone, v.address, v.website].filter(Boolean).join(" · ")}</span></span>
                    <span className="num">{vendorPrice(v) ? fmtMoney(vendorPrice(v), v.currency) : "—"} <span className="muted" style={{ fontSize: "7pt" }}>{v.quote > 0 ? "báo giá" : "ước tính"}</span></span>
                  </div>
                ))}
              </div>
            );
          })}
        </section>
      </div>

      {/* ------------------------------------------------ timeline */}
      <div className="pp-sheet">
        <section style={{ marginTop: 0 }}>
          <h2>3. Lộ trình việc cần làm</h2>
          {phases.map(({ ph, tasks }) => (
            <div key={ph.key}>
              <h3>{ph.label}</h3>
              <table>
                <tbody>
                  {tasks.map((x) => (
                    <tr key={x.id}>
                      <td style={{ width: "5%" }}><span className="check" style={x.status === "done" ? { background: "var(--ink)" } : undefined} /></td>
                      <td style={{ width: "14%", whiteSpace: "nowrap" }}>{fmtDate(x.dueDate)}</td>
                      <td><b>{x.title}</b>{x.milestone && <> <span className="tag">mốc chính</span></>}<div className="muted" style={{ fontSize: "8pt" }}>{x.detail}</div></td>
                      <td style={{ width: "14%" }} className="muted">{x.owner || x.category}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
        </section>
      </div>

      {/* ------------------------------------------------ day, risks, style */}
      <div className="pp-sheet">
        <section style={{ marginTop: 0 }}>
          <h2>4. Kịch bản ngày cưới</h2>
          {p.ceremonies.map((c) => {
            const items = d.day.filter((x) => x.ceremonyId === c.id).sort((a, z) => a.start.localeCompare(z.start));
            if (!items.length) return null;
            return (
              <div key={c.id}>
                <h3>{c.name} · {c.date ? fmtDate(c.date) : ""} {c.location && <span className="muted">· {c.location}</span>}</h3>
                <table>
                  <thead><tr><th style={{ width: "18%" }}>Giờ</th><th>Nội dung</th><th style={{ width: "22%" }}>Phụ trách</th></tr></thead>
                  <tbody>{items.map((x) => <tr key={x.id}><td className="num" style={{ textAlign: "left" }}>{x.start}–{x.end}</td><td>{x.title}</td><td className="muted">{x.owner}</td></tr>)}</tbody>
                </table>
              </div>
            );
          })}
        </section>

        <section>
          <h2>5. Rủi ro & phương án dự phòng</h2>
          <table>
            <thead><tr><th>Rủi ro</th><th style={{ width: "9%" }}>Mức</th><th>Phòng ngừa</th><th>Nếu xảy ra</th></tr></thead>
            <tbody>{[...d.risks].sort((x, y) => y.likelihood * y.impact - x.likelihood * x.impact).map((r) => (
              <tr key={r.id}><td><b>{r.title}</b></td><td className="num">{r.likelihood * r.impact}/25</td><td>{r.mitigation}</td><td className="muted">{r.contingency}</td></tr>
            ))}</tbody>
          </table>
        </section>

        <section style={{ breakInside: "avoid" }}>
          <h2>6. Phong cách & ảnh mẫu đã chọn</h2>
          <p style={{ marginTop: 0 }}><b>{d.concept.theme || style?.label}</b> · Trang trí: {d.concept.decor.map((x) => x.name).join(", ")}</p>
          {picked.length > 0 ? (
            <div className="photos">
              {picked.map((o) => (
                <figure key={o!.id} style={{ margin: 0 }}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={o!.thumb} alt={o!.title} referrerPolicy="no-referrer" />
                  <figcaption className="muted" style={{ fontSize: "7pt" }}>{o!.creator || o!.title} · {o!.license}</figcaption>
                </figure>
              ))}
            </div>
          ) : <p className="muted">Chưa chọn ảnh mẫu.</p>}
        </section>

        <section>
          <h2>7. Ghi chú</h2>
          <ul style={{ paddingLeft: "5mm", fontSize: "9pt" }}>
            <li>Giá bình quân là mức tham khảo thị trường thành phố lớn; giá từng nhà cung cấp là ước tính theo phân khúc. Luôn xin báo giá bằng văn bản.</li>
            <li>Nhà cung cấp lấy từ OpenStreetMap: gọi xác nhận còn hoạt động và còn lịch trống trước khi đặt cọc.</li>
            {p.fx && <li>Tỷ giá dùng để quy đổi: 1 JPY = {p.fx.jpyToVnd} VND ({p.fx.source}, {fmtDate(p.fx.date)}).</li>}
          </ul>
        </section>
      </div>
    </div>
  );
}
