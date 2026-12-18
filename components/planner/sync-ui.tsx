"use client";
import { useEffect, useState } from "react";
import { AlertTriangle, Cloud, CloudOff, ExternalLink, Loader2, LogOut, RefreshCw } from "lucide-react";
import { connect, disconnect, push, refresh, resolve, startSync, useSync } from "@/lib/planner/sync";
import { resetAll } from "@/lib/planner/store";

const LABEL: Record<string, string> = {
  off: "", unconfigured: "Chỉ lưu trên máy này", "signed-out": "Chưa kết nối Google Drive", syncing: "Đang đồng bộ…",
  saved: "Đã lưu lên Google Drive", dirty: "Có thay đổi chưa lưu", conflict: "Cần chọn bản dữ liệu", error: "Lỗi đồng bộ",
};

export function useStartSync() { useEffect(() => { startSync(); }, []); }

export function SyncBadge({ compact = false }: { compact?: boolean }) {
  useStartSync();
  const s = useSync();
  if (s.status === "off") return null;
  const Icon = s.status === "syncing" ? Loader2 : s.status === "saved" || s.status === "dirty" ? Cloud : s.status === "conflict" || s.status === "error" ? AlertTriangle : CloudOff;
  const tone = s.status === "saved" ? "text-emerald-700" : s.status === "conflict" || s.status === "error" ? "text-red-700" : "text-muted-foreground";
  return (
    <a href={undefined} onClick={() => { if (s.status === "signed-out") void connect().catch(() => {}); }}
      className={`flex cursor-pointer items-center gap-1.5 text-[11px] ${tone}`} title={s.message ?? LABEL[s.status]}>
      <Icon size={13} className={s.status === "syncing" ? "animate-spin" : ""} />{!compact && <span>{LABEL[s.status]}</span>}
    </a>
  );
}

export function DriveCard() {
  useStartSync();
  const s = useSync();
  const [busy, setBusy] = useState(false);
  const run = async (fn: () => Promise<unknown>) => { setBusy(true); try { await fn(); } catch { /* state carries message */ } finally { setBusy(false); } };
  if (s.status === "unconfigured") return (
    <p className="text-sm text-muted-foreground">Bản này chưa được cấu hình Google Client ID nên dữ liệu chỉ lưu trong trình duyệt. Hãy tải bản sao lưu thường xuyên.</p>
  );
  return (
    <div className="space-y-3 text-sm">
      <p className="text-muted-foreground">Dữ liệu lưu trong file <b>wedding-planner-data.json</b> trên Google Drive của bạn. App chỉ được quyền với chính file nó tạo (không đọc được file khác). Trang web không lưu dữ liệu của bạn.</p>
      <div className="flex items-center gap-2"><SyncBadge />{s.lastSync && <span className="text-[11px] text-muted-foreground">· lần cuối {new Date(s.lastSync).toLocaleString("vi-VN")}</span>}</div>
      {s.message && <p className="text-xs text-red-700">{s.message}</p>}
      {s.status === "conflict" && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 p-3">
          <p className="mb-2 text-xs">Dữ liệu trên Drive khác với máy này. Chọn bản muốn giữ (bản kia sẽ bị thay thế — nên tải bản sao lưu trước):</p>
          <div className="flex flex-wrap gap-2">
            <button disabled={busy} className="btn-primary" onClick={() => run(() => resolve("drive"))}>Dùng bản trên Drive</button>
            <button disabled={busy} className="btn-ghost" onClick={() => { if (window.confirm("Ghi đè file trên Drive bằng dữ liệu của máy này?")) void run(() => resolve("device")); }}>Ghi bản máy này lên Drive</button>
          </div>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        {s.status === "signed-out" || s.status === "error"
          ? <button disabled={busy} className="btn-primary" onClick={() => run(connect)}><Cloud size={15} /> Kết nối Google Drive</button>
          : <>
            <button disabled={busy || s.status === "syncing"} className="btn-ghost" onClick={() => run(push)}><Cloud size={15} /> Lưu ngay</button>
            <button disabled={busy || s.status === "syncing"} className="btn-ghost" onClick={() => { if (window.confirm("Tải lại từ Drive? Thay đổi chưa lưu trên máy này sẽ mất.")) void run(refresh); }}><RefreshCw size={15} /> Tải lại từ Drive</button>
          </>}
        {s.link && <a className="btn-ghost" href={s.link} target="_blank" rel="noopener noreferrer"><ExternalLink size={15} /> Mở file trên Drive</a>}
        {s.status !== "signed-out" && <button className="btn-ghost" onClick={() => disconnect(false, resetAll)}><LogOut size={15} /> Ngắt kết nối</button>}
        <button className="btn-ghost border-red-300 text-red-700" onClick={() => { if (window.confirm("Đăng xuất và XOÁ dữ liệu trên trình duyệt này? (File trên Drive vẫn giữ nguyên.)")) disconnect(true, resetAll); }}>Đăng xuất & xoá khỏi máy này</button>
      </div>
      <p className="text-[11px] text-muted-foreground">Dùng máy người khác? Bấm “Đăng xuất & xoá khỏi máy này” khi xong.</p>
    </div>
  );
}

/** Shown above the setup wizard: an existing plan on Drive can be opened instead of starting over. */
export function OpenFromDrive() {
  useStartSync();
  const s = useSync();
  const [busy, setBusy] = useState(false);
  if (s.status === "unconfigured" || s.status === "off") return null;
  return (
    <div className="mx-auto mb-6 flex max-w-2xl flex-wrap items-center justify-between gap-3 rounded-2xl border bg-white/80 p-4 text-sm">
      <span>Đã có kế hoạch trên Google Drive?</span>
      <button disabled={busy} className="btn-primary" onClick={async () => { setBusy(true); try { await connect(); } catch { /* shown in badge */ } finally { setBusy(false); } }}>
        <Cloud size={15} /> Mở từ Google Drive</button>
      {s.message && <span className="w-full text-xs text-red-700">{s.message}</span>}
    </div>
  );
}
