// Expert planning templates for a Vietnam–Japan wedding. Generic know-how only:
// no real names, dates, venues or prices. Legal/visa items must be re-checked with
// the authorities because requirements change.

export const PHASES = [
  { key: "12m", label: "12+ tháng trước", daysBefore: 365 },
  { key: "9m", label: "9–12 tháng", daysBefore: 300 },
  { key: "6m", label: "6–9 tháng", daysBefore: 210 },
  { key: "4m", label: "4–6 tháng", daysBefore: 140 },
  { key: "2m", label: "2–3 tháng", daysBefore: 75 },
  { key: "1m", label: "1 tháng", daysBefore: 30 },
  { key: "2w", label: "2 tuần", daysBefore: 14 },
  { key: "1w", label: "1 tuần", daysBefore: 7 },
  { key: "d0", label: "Ngày cưới", daysBefore: 0 },
  { key: "after", label: "Sau cưới", daysBefore: -30 },
] as const;

export const TASK_CATEGORIES = [
  "Kế hoạch", "Giấy tờ", "Ngân sách", "Địa điểm", "Nhà cung cấp", "Trang phục", "Khách mời",
  "Nghi lễ", "Di chuyển", "Trang trí", "Ngày cưới", "Sau cưới",
];

// key, phase, category, title, detail, durationDays, milestone, dependsOn(keys)
type T = [string, string, string, string, string, number, boolean, string[]];
export const CHECKLIST: T[] = [
  ["vision", "12m", "Kế hoạch", "Thống nhất phong cách & quy mô cưới", "Hai bên gia đình thống nhất: tổ chức ở Việt Nam, Nhật hay cả hai; số tiệc; quy mô khách; phong cách (truyền thống/hiện đại).", 14, true, []],
  ["date", "12m", "Kế hoạch", "Chọn ngày cưới (xem ngày tốt)", "Xem ngày theo tuổi hai bên nếu gia đình theo phong tục; tránh tháng 7 âm lịch, Tết, Obon, Golden Week (giá vé cao). Chuẩn bị 2–3 phương án ngày.", 14, true, ["vision"]],
  ["budget", "12m", "Ngân sách", "Lập ngân sách tổng & nguồn tiền", "Chốt tổng ngân sách (VND/JPY), ai đóng góp phần nào, quỹ dự phòng 5–10%.", 7, true, ["vision"]],
  ["guestdraft", "12m", "Khách mời", "Lập danh sách khách mời sơ bộ", "Chia theo nhà trai/nhà gái, nhóm (họ hàng, bạn bè, đồng nghiệp), quốc gia (VN/JP) để ước lượng số bàn.", 14, false, ["vision"]],
  ["venue", "9m", "Địa điểm", "Khảo sát & đặt cọc nhà hàng / địa điểm", "So sánh ít nhất 3 nơi: sức chứa, giá/bàn, vị trí, phương án mưa, giờ trống. Đọc kỹ điều khoản huỷ/đổi ngày trước khi cọc.", 30, true, ["date", "budget", "guestdraft"]],
  ["photo", "9m", "Nhà cung cấp", "Chọn studio chụp ảnh cưới / quay phim", "Xem portfolio thật, hỏi gói gồm gì (số ảnh, album, phim highlight), thời gian giao. Ảnh cưới ngoại cảnh nên chụp 3–5 tháng trước cưới.", 21, false, ["date"]],
  ["docs_check", "9m", "Giấy tờ", "Tìm hiểu thủ tục đăng ký kết hôn có yếu tố nước ngoài", "Liệt kê giấy tờ cần cho đăng ký kết hôn ở VN hoặc Nhật (ví dụ: giấy xác nhận tình trạng hôn nhân; 婚姻届; 婚姻要件具備証明書 khi một bên là người nước ngoài). Kiểm tra yêu cầu mới nhất tại UBND / Đại sứ quán / 市区町村役場.", 14, true, ["vision"]],
  ["mc_music", "6m", "Nhà cung cấp", "Đặt MC, ban nhạc / DJ", "MC song ngữ Việt–Nhật nếu có khách Nhật. Gửi trước kịch bản và cách đọc tên.", 14, false, ["venue"]],
  ["decor", "6m", "Trang trí", "Chọn concept, màu chủ đạo & đơn vị trang trí/hoa", "Chốt màu chủ đạo, hoa theo mùa, backdrop, cổng hoa, bàn gallery, tráp.", 21, false, ["venue"]],
  ["attire", "6m", "Trang phục", "Chọn váy cưới, áo dài, vest (thử & đặt may)", "Áo dài cho lễ gia tiên, váy cho tiệc; nếu tổ chức ở Nhật có thể thuê 白無垢/色打掛. Đặt may cần 2–3 tháng.", 30, false, ["vision"]],
  ["visa", "6m", "Giấy tờ", "Chuẩn bị visa cho người thân đi Nhật / Việt Nam", "Visa ngắn hạn Nhật (短期滞在) thường cần thư mời, giấy bảo lãnh (身元保証書), lịch trình. Nộp sớm: xét duyệt có thể mất vài tuần.", 45, true, ["guestdraft", "date"]],
  ["rings", "4m", "Trang phục", "Đặt nhẫn cưới", "Đo size, khắc tên/ngày; đặt trước ít nhất 6–8 tuần.", 14, false, []],
  ["prewedding", "4m", "Nhà cung cấp", "Chụp ảnh cưới (pre-wedding)", "Lên lịch theo thời tiết; chuẩn bị trang phục, phụ kiện; đặt lịch makeup.", 7, false, ["photo", "attire"]],
  ["flights", "4m", "Di chuyển", "Đặt vé máy bay & khách sạn cho khách đi xa", "Gom lịch bay của gia đình hai nước; đặt phòng theo block để có giá nhóm.", 14, false, ["visa"]],
  ["engagement", "4m", "Nghi lễ", "Lễ dạm ngõ / ăn hỏi", "Nhà trai sang thưa chuyện; lễ ăn hỏi với tráp (số lẻ: 5/7/9), đội bê tráp, phong bì. Chốt ngày giờ với hai họ.", 7, true, ["date"]],
  ["invites", "2m", "Khách mời", "Thiết kế & in thiệp / gửi thiệp điện tử", "Song ngữ nếu có khách Nhật; ghi rõ giờ đón khách, địa chỉ, bản đồ, hạn RSVP.", 14, true, ["venue"]],
  ["menu", "2m", "Địa điểm", "Thử món & chốt thực đơn", "Lưu ý khách ăn chay, dị ứng; khách Nhật có thể chưa quen món cay/nặng mùi.", 7, false, ["venue"]],
  ["registration", "2m", "Giấy tờ", "Đăng ký kết hôn", "Nộp hồ sơ theo nơi đăng ký đã chọn; sau đó cập nhật giấy tờ cư trú nếu cần.", 30, true, ["docs_check"]],
  ["rsvp", "1m", "Khách mời", "Chốt RSVP & số bàn", "Gọi nhắc người chưa trả lời; báo số khách cuối cùng cho nhà hàng (thường trước 7–10 ngày).", 10, true, ["invites"]],
  ["seating", "1m", "Khách mời", "Xếp sơ đồ bàn tiệc", "Ưu tiên họ hàng gần sân khấu; khách Nhật ngồi cùng nhau, có người hỗ trợ ngôn ngữ.", 5, false, ["rsvp"]],
  ["script", "1m", "Ngày cưới", "Viết kịch bản ngày cưới & phân công", "Dòng thời gian từng phút, người phụ trách từng việc, số điện thoại liên lạc.", 7, true, ["mc_music"]],
  ["final_pay", "2w", "Ngân sách", "Thanh toán đợt cuối & chuẩn bị phong bì", "Đối chiếu hợp đồng; chuẩn bị tiền mặt phong bì cho đội bê tráp, tài xế, phụ giúp.", 5, false, []],
  ["rehearsal", "1w", "Ngày cưới", "Tổng duyệt với MC, nhà hàng, gia đình", "Đi thử lối vào, vị trí đứng, thứ tự nghi lễ, âm thanh, trình chiếu.", 1, true, ["script"]],
  ["emergency", "1w", "Ngày cưới", "Chuẩn bị túi khẩn cấp", "Kim chỉ, băng dán, thuốc, sạc dự phòng, ô, khăn giấy, giày dự phòng.", 1, false, []],
  ["wedding", "d0", "Ngày cưới", "Ngày cưới", "Theo kịch bản; giao một người giữ điện thoại & phong bì; tận hưởng ngày của hai bạn.", 1, true, ["rehearsal", "seating"]],
  ["thanks", "after", "Sau cưới", "Ghi sổ tiền mừng & gửi lời cảm ơn", "Đối chiếu sổ tiền mừng; gửi lời cảm ơn trong 2–4 tuần; お返し cho khách Nhật nếu phù hợp.", 21, false, ["wedding"]],
  ["afterdocs", "after", "Sau cưới", "Cập nhật giấy tờ sau cưới", "Đổi họ (nếu có), thẻ cư trú, bảo hiểm, ngân hàng, công ty.", 30, false, ["registration"]],
];

export const BUDGET_GUIDE = [
  { category: "Tiệc cưới (nhà hàng)", share: 0.42 },
  { category: "Chụp ảnh & quay phim", share: 0.1 },
  { category: "Trang phục & làm đẹp", share: 0.08 },
  { category: "Trang trí & hoa", share: 0.08 },
  { category: "Lễ hỏi & tráp", share: 0.06 },
  { category: "Nhẫn cưới", share: 0.06 },
  { category: "Di chuyển & lưu trú", share: 0.08 },
  { category: "Âm nhạc & MC", share: 0.03 },
  { category: "Thiệp & quà cảm ơn", share: 0.03 },
  { category: "Dự phòng", share: 0.06 },
];

export const VENDOR_TYPES = [
  "Nhà hàng / tiệc", "Chụp ảnh", "Quay phim", "Trang điểm", "Váy / áo dài", "Vest", "Hoa & trang trí",
  "MC", "Ban nhạc / DJ", "Tráp ăn hỏi", "Thiệp", "Xe hoa / di chuyển", "Nhẫn", "Khác",
];

export const VENUE_CRITERIA = [
  { key: "capacity", label: "Sức chứa phù hợp", weight: 3 },
  { key: "cost", label: "Chi phí", weight: 5 },
  { key: "location", label: "Vị trí & đi lại", weight: 3 },
  { key: "space", label: "Không gian / chụp ảnh", weight: 4 },
  { key: "food", label: "Ẩm thực & dịch vụ", weight: 4 },
  { key: "rain", label: "Phương án mưa", weight: 2 },
  { key: "flex", label: "Linh hoạt ngày giờ", weight: 2 },
];

export const CEREMONY_KINDS = [
  { kind: "dam-ngo", name: "Lễ dạm ngõ", country: "VN" },
  { kind: "an-hoi", name: "Lễ ăn hỏi", country: "VN" },
  { kind: "vu-quy", name: "Lễ vu quy / gia tiên nhà gái", country: "VN" },
  { kind: "thanh-hon", name: "Lễ thành hôn / gia tiên nhà trai", country: "VN" },
  { kind: "tiec-vn", name: "Tiệc cưới tại Việt Nam", country: "VN" },
  { kind: "kyoshiki", name: "Lễ cưới tại Nhật (挙式)", country: "JP" },
  { kind: "hiroen", name: "Tiệc cưới tại Nhật (披露宴)", country: "JP" },
] as const;

// Run-of-show templates (relative clock times, editable).
export const DAY_TEMPLATES: Record<string, { label: string; items: [string, string, string, string][] }> = {
  "vn-traditional": {
    label: "Ngày cưới truyền thống Việt Nam",
    items: [
      ["05:00", "07:00", "Trang điểm, làm tóc cô dâu", "Nhà gái"],
      ["07:30", "08:00", "Nhà trai tập trung, chuẩn bị tráp & xe", "Nhà trai"],
      ["08:30", "09:00", "Nhà trai đến, giới thiệu hai họ", "Nhà gái"],
      ["09:00", "09:30", "Lễ gia tiên nhà gái (vu quy), trao quà cưới", "Nhà gái"],
      ["09:30", "10:00", "Rước dâu về nhà trai", "Nhà trai"],
      ["10:15", "10:45", "Lễ gia tiên nhà trai (thành hôn)", "Nhà trai"],
      ["11:00", "12:00", "Chụp ảnh gia đình, nghỉ ngơi", "Nhà trai"],
      ["16:30", "17:30", "Chuẩn bị tiệc, makeup lại, đón khách & chụp ảnh backdrop", "Nhà hàng"],
      ["18:00", "18:30", "Khai tiệc: MC, cô dâu chú rể vào, cảm ơn của đại diện gia đình", "Nhà hàng"],
      ["18:30", "19:00", "Cắt bánh, rót rượu, nâng ly", "Nhà hàng"],
      ["19:00", "20:30", "Dùng tiệc, chào bàn, văn nghệ", "Nhà hàng"],
      ["20:30", "21:00", "Tiễn khách, đối chiếu phong bì", "Nhà hàng"],
    ],
  },
  "jp-reception": {
    label: "Tiệc cưới kiểu Nhật (披露宴)",
    items: [
      ["10:00", "12:00", "Trang điểm, trang phục (着付け), chụp ảnh trước lễ", "会場"],
      ["12:00", "12:30", "Đón khách (受付), nhận ご祝儀", "受付"],
      ["12:30", "13:00", "Lễ cưới (挙式): thề nguyện, trao nhẫn", "会場"],
      ["13:15", "13:25", "Cô dâu chú rể vào tiệc (新郎新婦入場), chào mừng", "MC"],
      ["13:25", "13:40", "Phát biểu chủ hôn (主賓挨拶), nâng ly (乾杯)", "MC"],
      ["13:40", "13:50", "Cắt bánh (ケーキ入刀)", "MC"],
      ["13:50", "14:30", "Dùng tiệc, thay trang phục (お色直し)", "会場"],
      ["14:30", "15:00", "Văn nghệ, phát biểu bạn bè, trình chiếu", "MC"],
      ["15:00", "15:15", "Thư cảm ơn bố mẹ, tặng hoa (花束贈呈)", "MC"],
      ["15:15", "15:30", "Lời cảm ơn (謝辞), tiễn khách & trao quà (引き出物)", "MC"],
    ],
  },
};

export const RISK_TEMPLATES: [string, string, number, number, string, string][] = [
  ["Mưa, bão vào ngày cưới", "Thời tiết", 3, 4, "Chọn địa điểm có sảnh trong nhà; theo dõi dự báo 10 ngày trước. VN mùa mưa ~tháng 5–10; Nhật mùa mưa (梅雨) ~tháng 6–7, bão ~tháng 8–9.", "Chuyển nghi lễ vào trong; chuẩn bị ô, thảm, xe đưa đón."],
  ["Visa người thân bị chậm hoặc từ chối", "Giấy tờ", 2, 5, "Nộp hồ sơ sớm, đủ giấy tờ bảo lãnh, có lịch trình rõ ràng.", "Livestream nghi lễ; tổ chức tiệc gặp mặt bổ sung."],
  ["Vé máy bay tăng giá mùa cao điểm", "Di chuyển", 4, 3, "Tránh Tết, Obon, Golden Week; đặt sớm 3–4 tháng; theo dõi giá.", "Chọn chặng bay nối chuyến hoặc ngày bay linh hoạt."],
  ["Chi phí phát sinh vượt ngân sách", "Chi phí", 4, 3, "Giữ quỹ dự phòng 5–10%; mọi phát sinh phải có báo giá bằng văn bản.", "Cắt hạng mục ít ưu tiên (quà, trang trí phụ)."],
  ["Chênh lệch tỷ giá JPY–VND", "Chi phí", 3, 2, "Ghi tỷ giá theo ngày; đổi tiền theo đợt; thanh toán bằng đồng tiền của hợp đồng.", "Điều chỉnh ngân sách theo tỷ giá thực tế."],
  ["Nhà cung cấp huỷ hoặc làm không đúng cam kết", "Nhà cung cấp", 2, 4, "Hợp đồng ghi rõ phạm vi, mốc giao, bồi hoàn; giữ danh sách nhà cung cấp dự phòng.", "Liên hệ nhà cung cấp dự phòng; dùng gói có sẵn."],
  ["Số khách thực tế khác dự kiến", "Khách mời", 3, 3, "Chốt RSVP đúng hạn, gọi nhắc; hỏi nhà hàng về bàn dự phòng.", "Đặt thêm 1–2 bàn dự phòng có thể huỷ."],
  ["Thất lạc trang phục / hành lý khi bay", "Di chuyển", 2, 4, "Mang trang phục cưới theo hành lý xách tay; chụp ảnh giấy tờ.", "Thuê trang phục tại chỗ; mua bảo hiểm du lịch."],
  ["Sức khoẻ cô dâu chú rể hoặc người thân", "Sức khoẻ", 2, 4, "Nghỉ ngơi tuần cuối; mang thuốc cơ bản; tiêm phòng nếu cần.", "Phân công người thay thế trong nghi lễ."],
  ["Bất đồng ngôn ngữ giữa khách Việt và Nhật", "Khách mời", 3, 2, "MC song ngữ, thực đơn & chương trình song ngữ, người hỗ trợ từng bàn.", "Chuẩn bị thẻ phiên dịch các câu chào hỏi."],
];

export const POST_CHECKLIST = [
  "Đối chiếu sổ tiền mừng với phong bì",
  "Gửi lời cảm ơn khách mời (VN) / お返し (JP)",
  "Thanh toán nốt các khoản còn lại",
  "Trả đồ thuê (trang phục, phụ kiện, trang trí)",
  "Nhận và lưu trữ ảnh, phim cưới (2 bản sao lưu)",
  "Đánh giá nhà cung cấp",
  "Cập nhật giấy tờ: họ tên, thẻ cư trú, bảo hiểm, ngân hàng",
  "Tổng kết ngân sách thực tế",
];

export const TRAVEL_TIPS = [
  "Hộ chiếu còn hạn ≥ 6 tháng",
  "Visa / giấy bảo lãnh đã duyệt",
  "Bảo hiểm du lịch",
  "SIM / eSIM, Wi-Fi",
  "Đổi tiền mặt (JPY/VND)",
  "Đón sân bay & phương tiện",
  "Phiếu khách sạn & địa chỉ song ngữ",
];

export const PALETTES = [
  { name: "Ivory & Gold", colors: ["#FBF7F0", "#E9DCC3", "#C9A86A", "#8C6A3F", "#3E3A35"] },
  { name: "Blush Garden", colors: ["#FFF5F3", "#F6D5D0", "#E8A9A0", "#9DB29A", "#4E5E4C"] },
  { name: "Sakura", colors: ["#FFF7FA", "#F9D9E5", "#EFA7C1", "#B8C6DB", "#5B6B86"] },
  { name: "Lotus Red", colors: ["#FFF8F1", "#F4D6B7", "#C8102E", "#8A1C2B", "#2F2A26"] },
  { name: "Sage Minimal", colors: ["#F7F7F2", "#DDE3D5", "#A9B8A0", "#6E7F66", "#333B31"] },
];
