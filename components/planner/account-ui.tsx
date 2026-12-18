"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Check, ChevronDown, CloudUpload, Loader2, Lock, LogOut, RefreshCw, Settings, ShieldCheck, Sparkles, UserRound, Wand2, Wallet } from "lucide-react";
import { Logo } from "./logo";
import { continueAsGuest, reload, resolve, save, signIn, signOut, startSession, useSession } from "@/lib/planner/session";
import { maskEmail } from "@/lib/planner/session-logic";

function useStart() { useEffect(() => { startSession(); }, []); }

const time = (iso?: string) => iso ? new Date(iso).toLocaleString("vi-VN", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "2-digit" }) : "";

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

/** Pages render only after the user signed in (or chose to try without an account). */
export function AuthGate({ children }: { children: React.ReactNode }) {
  useStart();
  const s = useSession();
  if (s.auth === "boot") return <div className="min-h-screen" />;
  if (s.auth === "signed-out" || s.auth === "signing-in") return <LoginScreen />;
  return <>{children}<ConflictDialog /></>;
}

function LoginScreen() {
  const s = useSession();
  const busy = s.auth === "signing-in";
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_1fr]">
      <section className="relative hidden overflow-hidden bg-[radial-gradient(ellipse_at_top_left,hsl(345_45%_90%),transparent_60%),radial-gradient(ellipse_at_bottom_right,hsl(38_65%_88%),transparent_55%)] p-12 lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3"><Logo size={44} /><span className="font-display text-2xl font-semibold shimmer-gold">Wedding Planner</span></div>
        <div className="max-w-md">
          <h1 className="font-display text-5xl font-semibold leading-tight">Một kế hoạch cưới trọn vẹn — trong vài phút.</h1>
          <ul className="mt-8 space-y-4 text-sm text-foreground/80">
            <li className="flex gap-3"><Wand2 className="mt-0.5 shrink-0 text-primary" size={18} />Nhập vài thông tin, ứng dụng tự lập việc cần làm, tìm nhà cung cấp và ước tính chi phí.</li>
            <li className="flex gap-3"><Wallet className="mt-0.5 shrink-0 text-primary" size={18} />Ngân sách, thực đơn, khách mời và lịch ngày cưới ở cùng một nơi — xuất PDF khi cần.</li>
            <li className="flex gap-3"><Lock className="mt-0.5 shrink-0 text-primary" size={18} />Bản lưu riêng tư trong tài khoản của bạn. Không ai khác xem được, kể cả trang web này.</li>
          </ul>
        </div>
        <p className="text-xs text-muted-foreground">Việt Nam · Nhật Bản</p>
      </section>

      <section className="flex items-center justify-center bg-background px-5 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 flex flex-col items-center gap-3 text-center lg:hidden">
            <Logo size={56} /><span className="font-display text-3xl font-semibold shimmer-gold">Wedding Planner</span>
          </div>
          <h2 className="font-display text-3xl font-semibold">{s.hint ? `Chào mừng trở lại, ${s.hint.name.split(" ").slice(-1)[0]}` : "Đăng nhập"}</h2>
          <p className="mt-2 text-sm text-muted-foreground">{s.hint ? "Đăng nhập để mở bản lưu kế hoạch của bạn." : "Đăng nhập để lưu và mở lại kế hoạch của bạn trên mọi thiết bị."}</p>

          <div className="mt-8 space-y-3">
            {s.hint ? <>
              <button disabled={busy} onClick={() => void signIn(false)}
                className="flex w-full items-center gap-3 rounded-2xl border bg-white px-4 py-3 text-left shadow-sm transition hover:border-primary/50 hover:shadow disabled:opacity-60">
                <span className="grid size-10 place-items-center rounded-full bg-primary/10 font-semibold text-primary">{s.hint.name.slice(0, 1).toUpperCase()}</span>
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">Tiếp tục với {s.hint.name}</span>
                  <span className="block truncate text-xs text-muted-foreground">{maskEmail(s.hint.email)}</span></span>
                {busy ? <Loader2 size={18} className="animate-spin" /> : <GoogleMark />}
              </button>
              <button disabled={busy} onClick={() => void signIn(true)} className="w-full text-center text-xs text-muted-foreground underline-offset-4 hover:underline">Dùng tài khoản khác</button>
            </> : (
              <button disabled={busy} onClick={() => void signIn(true)}
                className="flex w-full items-center justify-center gap-3 rounded-2xl border bg-white px-4 py-3 text-sm font-medium shadow-sm transition hover:border-primary/50 hover:shadow disabled:opacity-60">
                {busy ? <Loader2 size={18} className="animate-spin" /> : <GoogleMark />} Đăng nhập với Google
              </button>
            )}
            {s.message && <p role="alert" className="rounded-xl bg-red-50 px-3 py-2 text-xs text-red-700">{s.message}</p>}
          </div>

          <div className="my-8 flex items-center gap-3 text-xs uppercase tracking-wider text-muted-foreground"><span className="h-px flex-1 bg-border" />hoặc<span className="h-px flex-1 bg-border" /></div>
          <button onClick={continueAsGuest} className="btn-ghost w-full"><Sparkles size={15} /> Dùng thử không cần tài khoản</button>
          <p className="mt-2 text-center text-xs text-muted-foreground">Bản dùng thử chỉ giữ trên trình duyệt này.</p>

          <div className="mt-10 flex gap-2 rounded-2xl bg-secondary/60 p-3 text-xs leading-relaxed text-muted-foreground">
            <ShieldCheck size={16} className="mt-0.5 shrink-0 text-emerald-700" />
            <span>Ứng dụng chỉ xin quyền với vùng lưu riêng của chính nó — không đọc email, ảnh hay tài liệu khác của bạn. Bản lưu không xuất hiện trong thư mục của bạn và không thể chia sẻ ra ngoài.</span>
          </div>
        </div>
      </section>
    </div>
  );
}

export function SaveButton() {
  const s = useSession();
  if (s.auth === "guest") return (
    <button onClick={() => void signIn(true)} className="btn-ghost h-9 text-xs" title="Đăng nhập để lưu kế hoạch vào tài khoản">
      <CloudUpload size={15} /> <span className="hidden sm:inline">Đăng nhập để lưu</span>
    </button>
  );
  if (s.auth !== "signed-in") return null;
  const saving = s.save === "saving";
  const needs = s.save === "dirty" || s.save === "error";
  return (
    <div className="flex items-center gap-2">
      <span className={`hidden text-xs md:inline ${s.save === "error" ? "text-red-700" : "text-muted-foreground"}`} title={s.message}>
        {s.save === "error" ? "Chưa lưu được" : s.save === "dirty" ? "Có thay đổi chưa lưu" : s.savedAt ? `Đã lưu ${time(s.savedAt)}` : ""}
      </span>
      <button disabled={saving || s.save === "conflict"} onClick={(e) => void save(e.nativeEvent)}
        className={`${needs ? "btn-primary" : "btn-ghost"} h-9 min-w-[5.5rem] text-xs`} title="Lưu (Ctrl/⌘ + S)">
        {saving ? <Loader2 size={15} className="animate-spin" /> : s.save === "saved" ? <Check size={15} /> : s.save === "error" ? <AlertTriangle size={15} /> : <CloudUpload size={15} />}
        {saving ? "Đang lưu" : s.save === "saved" ? "Đã lưu" : "Lưu"}
      </button>
    </div>
  );
}

export function AccountMenu() {
  const s = useSession();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const close = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);
  const acc = s.account;
  const out = () => {
    if ((s.save === "dirty" || s.save === "conflict") && !window.confirm("Có thay đổi chưa lưu. Vẫn đăng xuất? (Thay đổi chưa lưu sẽ mất.)")) return;
    signOut();
  };
  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen(!open)} className="flex h-9 items-center gap-2 rounded-full border bg-white/80 pl-1 pr-2 text-xs hover:border-primary/40" aria-expanded={open} aria-haspopup="menu" aria-label="Tài khoản và bản lưu">
        {acc?.picture
          // eslint-disable-next-line @next/next/no-img-element
          ? <img src={acc.picture} alt="" referrerPolicy="no-referrer" className="size-7 rounded-full" />
          : <span className="grid size-7 place-items-center rounded-full bg-primary/10 text-primary">{acc ? acc.name.slice(0, 1).toUpperCase() : <UserRound size={15} />}</span>}
        <span className="hidden max-w-[8rem] truncate sm:inline">{acc?.name ?? "Dùng thử"}</span><ChevronDown size={14} />
      </button>
      {open && (
        <div className="absolute right-0 z-50 mt-2 w-64 rounded-2xl border bg-white p-2 text-sm shadow-lg">
          <div className="px-3 py-2">
            <div className="truncate font-medium">{acc?.name ?? "Chế độ dùng thử"}</div>
            <div className="truncate text-xs text-muted-foreground">{acc ? acc.email : "Dữ liệu chỉ ở trình duyệt này"}</div>
          </div>
          <div className="my-1 h-px bg-border" />
          {acc && <button className="menu-item" onClick={() => { setOpen(false); if (s.save !== "dirty" || window.confirm("Bỏ thay đổi chưa lưu và mở lại bản đã lưu?")) void reload(); }}><RefreshCw size={15} /> Mở lại bản đã lưu</button>}
          {!acc && <button className="menu-item" onClick={() => { setOpen(false); void signIn(true); }}><CloudUpload size={15} /> Đăng nhập để lưu</button>}
          <Link href="/settings" className="menu-item" onClick={() => setOpen(false)}><Settings size={15} /> Cài đặt & sao lưu</Link>
          <div className="my-1 h-px bg-border" />
          <button className="menu-item text-red-700" onClick={() => { setOpen(false); if (acc) out(); else if (window.confirm("Thoát dùng thử và xoá dữ liệu trên trình duyệt này?")) signOut(true); }}>
            <LogOut size={15} /> {acc ? "Đăng xuất" : "Thoát dùng thử"}</button>
        </div>
      )}
    </div>
  );
}

function ConflictDialog() {
  const s = useSession();
  if (s.save !== "conflict") return null;
  return (
    <div className="fixed inset-0 z-[60] grid place-items-center bg-black/30 p-4" role="dialog" aria-modal="true" aria-labelledby="conflict-title">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl">
        <div className="mb-3 grid size-10 place-items-center rounded-full bg-amber-100 text-amber-700"><AlertTriangle size={20} /></div>
        <h2 id="conflict-title" className="font-display text-2xl font-semibold">Có bản lưu mới hơn</h2>
        <p className="mt-2 text-sm text-muted-foreground">Tài khoản của bạn có bản lưu lúc <b>{time(s.conflictAt)}</b> (có thể từ thiết bị khác), khác với bản đang làm trên trình duyệt này. Chọn bản muốn giữ:</p>
        <div className="mt-5 grid gap-2">
          <button className="btn-primary" onClick={(e) => void resolve("account", e.nativeEvent)}>Mở bản đã lưu trong tài khoản</button>
          <button className="btn-ghost" onClick={(e) => { if (window.confirm("Thay bản lưu trong tài khoản bằng bản đang làm?")) void resolve("draft", e.nativeEvent); }}>Giữ bản đang làm và lưu đè</button>
        </div>
      </div>
    </div>
  );
}

export function TopBar() {
  return (
    <div className="sticky top-0 z-40 -mx-4 mb-4 flex items-center justify-end gap-2 border-b border-transparent bg-background/70 px-4 py-2 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10">
      <Link href="/plan" className="mr-auto flex items-center gap-2 lg:hidden"><Logo size={30} /><span className="font-display text-lg font-semibold">Wedding Planner</span></Link>
      <SaveButton /><AccountMenu />
    </div>
  );
}

/** Settings card: where the plan is kept and how to leave a shared computer. */
export function AccountCard() {
  const s = useSession();
  if (s.auth === "unconfigured") return <p className="text-sm text-muted-foreground">Bản này chưa cấu hình đăng nhập Google nên dữ liệu chỉ lưu trong trình duyệt. Hãy tải bản sao lưu thường xuyên.</p>;
  if (s.auth === "guest") return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">Bạn đang dùng thử: kế hoạch chỉ nằm trong trình duyệt này. Đăng nhập để lưu vào tài khoản và mở lại trên thiết bị khác — bản đang làm sẽ được giữ.</p>
      <button className="btn-primary" onClick={() => void signIn(true)}><CloudUpload size={15} /> Đăng nhập để lưu</button>
    </div>
  );
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">Đang đăng nhập: <b className="text-foreground">{s.account?.name}</b> ({s.account?.email}).</p>
      <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
        <li>Bấm <b>Lưu</b> (hoặc Ctrl/⌘ + S) để lưu bản đang làm vào vùng lưu riêng của ứng dụng trong tài khoản Google của bạn. Trong lúc làm, bản nháp được giữ tạm trên trình duyệt này.</li>
        <li>Vùng lưu này ẩn: không hiện trong thư mục của bạn, không chia sẻ được, và chỉ ứng dụng này (khi bạn đăng nhập) đọc được. Trang web không nhận dữ liệu của bạn.</li>
        <li>Chỉ thao tác bấm/phím thật mới lưu; lệnh giả lập từ script bị bỏ qua. Mã đăng nhập chỉ giữ trong bộ nhớ, đóng tab là mất.</li>
      </ul>
      <div className="flex flex-wrap gap-2"><SaveButton />
        <button className="btn-ghost" onClick={() => { if (window.confirm("Đăng xuất và quên tài khoản trên máy này?")) signOut(true); }}><LogOut size={15} /> Đăng xuất & quên tài khoản trên máy này</button>
      </div>
      {s.message && <p className="text-xs text-red-700">{s.message}</p>}
    </div>
  );
}
