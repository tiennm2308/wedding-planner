# Kiến trúc: Wedding Planner

Web lập kế hoạch cưới Việt–Nhật. Web chạy dạng **trang tĩnh trên GitHub Pages**. **Dữ liệu nằm trong
vùng lưu riêng (appDataFolder) trong tài khoản Google của chính người dùng.** Không có server, không có database (ADR 0002, 0004). Phải đăng nhập (hoặc chọn dùng thử) mới vào app; chỉ nút Lưu / Ctrl+S mới ghi lên tài khoản.

## Sơ đồ

```mermaid
flowchart LR
  GH[GitHub repo] -->|Actions: lint, test, build| PAGES[GitHub Pages<br/>HTML/JS tĩnh, không có dữ liệu]
  PAGES --> UI[Trình duyệt<br/>Next.js static export]
  UI <--> LS[(localStorage<br/>bản cache trên máy)]
  UI -->|Google Identity Services<br/>scope drive.appdata + openid| G[Google OAuth]
  UI <-->|Drive API v3| DRIVE[(appDataFolder của người dùng<br/>planner-save.json, ẩn)]
```

## Lớp code

| Lớp | File | Ghi chú |
|---|---|---|
| Kế hoạch trọn gói (trang chủ) | `app/(app)/plan/page.tsx`, `components/planner/plan-builder.tsx` | Nhập vài điểm ở trên, bấm một nút, kết quả bên dưới: ai làm gì, liên hệ ai, bình quân bao nhiêu, hạn đặt, ảnh mẫu (ADR 0003) |
| Tạo kế hoạch | `lib/planner/generate.ts`, `lib/planner/market.ts` (+ test) | Quy tắc thuần, offline; mục tự tạo có `auto: true`, mục người dùng sửa được giữ khi tạo lại |
| Thực đơn tiệc | `lib/planner/menu.ts` (+ test), `COURSES`/`DRINKS`/`VIEWS` trong `market.ts` | Set món theo bàn/khách, đồ uống, phí + thuế; view địa điểm |
| Giá & tổng | `lib/planner/pricing.ts`, `lib/planner/plan-view.ts` (+ test) | Giá ước tính theo phân khúc cho từng nhà cung cấp; số tiền mỗi mục (hợp đồng > bên đã chọn > bình quân); mục bỏ tick không tính |
| Bản in PDF | `app/print/page.tsx`, `components/planner/print-plan.tsx` | A4, in bằng "Lưu dưới dạng PDF" của trình duyệt |
| Gợi ý trực tuyến | `lib/planner/discover.ts` (+ test) | Nominatim, Overpass (OSM), Openverse, Wikimedia Commons; chỉ gửi tên thành phố và từ khoá |
| Trang chi tiết (13 module) | `app/(app)/<module>/page.tsx` | dashboard, timeline, budget, guests, vendors, venues, concept, wedding-day, travel, risks, invitation, post-wedding, settings |
| Khung giao diện | `app/(app)/layout.tsx`, `components/planner/nav.tsx`, `setup-gate.tsx`, `setup-wizard.tsx`, `ui.tsx` | Sidebar trên desktop, thanh dưới trên mobile; chưa có hồ sơ thì chuyển về `/plan` |
| Kiểu dữ liệu | `lib/planner/types.ts` | `PlannerData` version 1: một object JSON chứa toàn bộ kế hoạch |
| Kiến thức nghề | `lib/planner/templates.ts` | Checklist 27 việc, tỷ lệ ngân sách, nghi lễ VN/JP, kịch bản ngày cưới, rủi ro mẫu |
| Logic thuần | `lib/planner/logic.ts` (+ `logic.test.ts`) | Ngày/đếm ngược theo múi giờ, tiền VND/JPY với tỷ giá có ngày, đường găng, RSVP, điểm địa điểm, rủi ro |
| Lưu trên máy | `lib/planner/store.ts` | `useSyncExternalStore` + localStorage, export/import JSON |
| Tài khoản & bản lưu | `lib/planner/cloud.ts`, `session.ts`, `session-logic.ts`, `components/planner/account-ui.tsx` | GIS token chỉ trong bộ nhớ; đọc/ghi bản lưu trong appDataFolder; màn hình đăng nhập, nút Lưu, xử lý xung đột |
| Đồng bộ | `lib/planner/sync.ts`, `components/planner/sync-ui.tsx` | Tự lưu sau 2,5 giây; phát hiện xung đột qua `modifiedTime`; có nút đăng xuất và xoá dữ liệu trên máy |

## Quy tắc dữ liệu

- Tiền là số nguyên kèm mã tiền tệ. Chỉ quy đổi khi có tỷ giá do người dùng nhập, có ghi ngày.
- Không bao giờ âm thầm ghi đè bản lưu đã bị sửa ở thiết bị khác: dừng lại và hỏi người dùng giữ bản nào.
- Không analytics, không tracker. Dữ liệu kế hoạch chỉ đi tới bản lưu riêng của người dùng. Gợi ý trực tuyến (có thể tắt) chỉ gửi tên thành phố, toạ độ và từ khoá phong cách (ADR 0003).

## Build & triển khai

- Local: `npm run dev`. Kiểm tra: `npm run lint && npm run typecheck && npm test && npm run build`.
- Pages: `.github/workflows/pages.yml` build với `NEXT_PUBLIC_BASE_PATH=/<repo>` và biến repo `GOOGLE_CLIENT_ID`.
- Giới hạn: không có RSVP online cho từng khách (cần backend). Mỗi trình duyệt có bộ nhớ riêng, bản lưu trong tài khoản là bản gốc.
