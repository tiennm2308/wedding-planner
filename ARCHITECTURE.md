# Kiến trúc: Wedding Planner

Web lập kế hoạch cưới Việt–Nhật. Web chạy dạng **trang tĩnh trên GitHub Pages**. **Dữ liệu nằm trong
Google Drive của chính người dùng.** Không có server, không có database (xem ADR 0002).

## Sơ đồ

```mermaid
flowchart LR
  GH[GitHub repo] -->|Actions: lint, test, build| PAGES[GitHub Pages<br/>HTML/JS tĩnh, không có dữ liệu]
  PAGES --> UI[Trình duyệt<br/>Next.js static export]
  UI <--> LS[(localStorage<br/>bản cache trên máy)]
  UI -->|Google Identity Services<br/>scope drive.file| G[Google OAuth]
  UI <-->|Drive API v3| DRIVE[(Google Drive của người dùng<br/>wedding-planner-data.json)]
```

## Lớp code

| Lớp | File | Ghi chú |
|---|---|---|
| Trang (13 module) | `app/(app)/<module>/page.tsx` | dashboard, timeline, budget, guests, vendors, venues, concept, wedding-day, travel, risks, invitation, post-wedding, settings |
| Khung giao diện | `app/(app)/layout.tsx`, `components/planner/nav.tsx`, `setup-gate.tsx`, `setup-wizard.tsx`, `ui.tsx` | Sidebar trên desktop, thanh dưới trên mobile; wizard 5 bước khi chưa có hồ sơ |
| Kiểu dữ liệu | `lib/planner/types.ts` | `PlannerData` version 1: một object JSON chứa toàn bộ kế hoạch |
| Kiến thức nghề | `lib/planner/templates.ts` | Checklist 27 việc, tỷ lệ ngân sách, nghi lễ VN/JP, kịch bản ngày cưới, rủi ro mẫu |
| Logic thuần | `lib/planner/logic.ts` (+ `logic.test.ts`) | Ngày/đếm ngược theo múi giờ, tiền VND/JPY với tỷ giá có ngày, đường găng, RSVP, điểm địa điểm, rủi ro |
| Lưu trên máy | `lib/planner/store.ts` | `useSyncExternalStore` + localStorage, export/import JSON |
| Google Drive | `lib/planner/drive.ts` | GIS token (chỉ giữ trong bộ nhớ), tìm/tạo/đọc/ghi file |
| Đồng bộ | `lib/planner/sync.ts`, `components/planner/sync-ui.tsx` | Tự lưu sau 2,5 giây; phát hiện xung đột qua `modifiedTime`; có nút đăng xuất và xoá dữ liệu trên máy |

## Quy tắc dữ liệu

- Tiền là số nguyên kèm mã tiền tệ. Chỉ quy đổi khi có tỷ giá do người dùng nhập, có ghi ngày.
- Không bao giờ âm thầm ghi đè file Drive đã bị sửa ở thiết bị khác: dừng lại và hỏi người dùng giữ bản nào.
- Không analytics, không tracker. Mọi dữ liệu chỉ đi tới file Drive của người dùng.

## Build & triển khai

- Local: `npm run dev`. Kiểm tra: `npm run lint && npm run typecheck && npm test && npm run build`.
- Pages: `.github/workflows/pages.yml` build với `NEXT_PUBLIC_BASE_PATH=/<repo>` và biến repo `GOOGLE_CLIENT_ID`.
- Giới hạn: không có RSVP online cho từng khách (cần backend). Mỗi trình duyệt có bộ nhớ riêng, Drive là bản gốc.
