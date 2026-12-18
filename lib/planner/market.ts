// Market knowledge: what a Vietnam–Japan wedding needs, who provides it, and what it usually costs.
// Prices are REFERENCE ranges for big cities (Hà Nội / TP.HCM; Tokyo / Osaka), 2025–2026, compiled
// from typical published packages. They are planning estimates, never quotes: the UI says so.
import type { Brief, Country, Currency } from "./types";

export type Tier = Brief["tier"];
export type Unit = "guest" | "fixed" | "invite";
/** [tight, mid, comfort] in the country's currency, per unit */
type Range = [number, number, number];

export interface Need {
  key: string;
  label: string;
  category: string;            // budget category shown to the user
  who: string;                 // who you contact
  priority?: string;           // priority chip that boosts this need
  country: Country;
  unit: Unit;
  price: Range;
  currency: Currency;
  task?: string;               // checklist key whose deadline is the booking deadline
  osm?: string[];              // Overpass selectors (without area) for discovering real businesses
  keywords?: string[];         // fallback name search (Nominatim, bounded to the city box)
  search: string;              // keywords for map / web search
  ask: string[];               // questions to ask when contacting
  when: (b: Brief) => boolean;
}

const vn = (b: Brief) => b.country !== "JP";
const jp = (b: Brief) => b.country !== "VN";
const has = (b: Brief, k: string) => b.ceremonies.includes(k);

export const NEEDS: Need[] = [
  // ---------------- Vietnam
  { key: "vn-venue", label: "Nhà hàng / trung tâm tiệc cưới", category: "Tiệc cưới (nhà hàng)", who: "Bộ phận sự kiện của nhà hàng / trung tâm tiệc", priority: "food",
    country: "VN", unit: "guest", price: [350_000, 550_000, 900_000], currency: "VND", task: "venue",
    osm: ['nwr["amenity"="events_venue"]', 'nwr["amenity"="restaurant"]["name"~"(?i)tiệc|cưới|wedding|palace|convention"]', 'nwr["amenity"="conference_centre"]'],
    keywords: ["tiệc cưới", "hội nghị tiệc cưới"],
    search: "trung tâm tiệc cưới", ask: ["Giá/bàn đã gồm đồ uống, VAT, phí phục vụ chưa?", "Số bàn tối thiểu, bàn dự phòng tính thế nào?", "Có MC, âm thanh, sân khấu, trang trí cơ bản kèm gói không?", "Điều khoản cọc, đổi ngày, huỷ?"],
    when: (b) => vn(b) && (has(b, "tiec-vn") || b.ceremonies.length === 0) },
  { key: "vn-photo", label: "Chụp ảnh cưới & phóng sự", category: "Chụp ảnh & quay phim", who: "Studio ảnh cưới", priority: "photo",
    country: "VN", unit: "fixed", price: [12_000_000, 25_000_000, 50_000_000], currency: "VND", task: "photo",
    osm: ['nwr["craft"="photographer"]', 'nwr["shop"="photo"]["name"~"(?i)studio|wedding|cưới"]'],
    keywords: ["studio ảnh cưới", "photographer"],
    search: "studio ảnh cưới", ask: ["Gói gồm ảnh pre-wedding, phóng sự ngày cưới hay cả hai?", "Số ảnh chỉnh sửa, album, thời gian giao?", "Phí di chuyển ngoại cảnh?", "Có quay phim highlight không?"],
    when: vn },
  { key: "vn-video", label: "Quay phim phóng sự", category: "Chụp ảnh & quay phim", who: "Ekip quay phim cưới", priority: "photo",
    country: "VN", unit: "fixed", price: [6_000_000, 15_000_000, 30_000_000], currency: "VND", task: "photo",
    keywords: ["quay phim cưới"],
    search: "quay phim phóng sự cưới", ask: ["Số máy quay, có flycam?", "Độ dài phim highlight & phim đầy đủ?", "Thời gian giao file?"],
    when: (b) => vn(b) && b.tier !== "tight" },
  { key: "vn-attire", label: "Váy cưới, áo dài, vest", category: "Trang phục & làm đẹp", who: "Cửa hàng áo cưới / may đo áo dài", priority: "attire",
    country: "VN", unit: "fixed", price: [8_000_000, 18_000_000, 40_000_000], currency: "VND", task: "attire",
    osm: ['nwr["shop"~"^(wedding|bridal)$"]', 'nwr["shop"="clothes"]["name"~"(?i)bridal|wedding|áo cưới|áo dài"]'],
    keywords: ["áo cưới", "bridal"],
    search: "áo cưới cho thuê", ask: ["Thuê hay may? Số lần thử, chỉnh sửa?", "Gói gồm váy tiệc + áo dài lễ + vest?", "Đặt cọc & thời gian giữ váy?"],
    when: vn },
  { key: "vn-makeup", label: "Trang điểm & làm tóc cô dâu", category: "Trang phục & làm đẹp", who: "Chuyên viên makeup cô dâu",
    country: "VN", unit: "fixed", price: [4_000_000, 8_000_000, 15_000_000], currency: "VND", task: "attire",
    osm: ['nwr["shop"="beauty"]["name"~"(?i)makeup|make up|bridal|cô dâu"]'],
    keywords: ["makeup", "trang điểm cô dâu"],
    search: "trang điểm cô dâu", ask: ["Gói gồm lễ ăn hỏi + ngày cưới?", "Có đi theo dặm lại cả ngày?", "Có trang điểm thử trước?"],
    when: vn },
  { key: "vn-decor", label: "Trang trí gia tiên, tiệc & hoa", category: "Trang trí & hoa", who: "Đơn vị wedding decor / tiệm hoa", priority: "decor",
    country: "VN", unit: "fixed", price: [15_000_000, 35_000_000, 80_000_000], currency: "VND", task: "decor",
    osm: ['nwr["shop"="florist"]'],
    keywords: ["florist", "hoa tươi"],
    search: "trang trí tiệc cưới", ask: ["Gói gồm gia tiên nhà gái, nhà trai, cổng hoa, backdrop, bàn gallery?", "Hoa tươi hay hoa lụa, theo mùa nào?", "Thời gian dựng & dọn?"],
    when: vn },
  { key: "vn-trap", label: "Tráp ăn hỏi & đội bê tráp", category: "Lễ hỏi & tráp", who: "Dịch vụ tráp ăn hỏi trọn gói",
    country: "VN", unit: "fixed", price: [6_000_000, 12_000_000, 25_000_000], currency: "VND", task: "engagement",
    keywords: ["tráp ăn hỏi"],
    search: "dịch vụ tráp ăn hỏi", ask: ["Số tráp (5/7/9) và lễ vật trong tráp?", "Có đội bê tráp, trang phục đội bê?", "Giao tận nhà, giờ nào?"],
    when: (b) => vn(b) && has(b, "an-hoi") },
  { key: "vn-mc", label: "MC & ban nhạc / âm thanh", category: "Âm nhạc & MC", who: "MC cưới (song ngữ nếu có khách Nhật)", priority: "music",
    country: "VN", unit: "fixed", price: [4_000_000, 10_000_000, 25_000_000], currency: "VND", task: "mc_music",
    search: "MC đám cưới", ask: ["MC nói được tiếng Nhật/Anh?", "Gặp trước để duyệt kịch bản mấy lần?", "Ban nhạc sống hay DJ, thời lượng?"],
    when: (b) => vn(b) && (has(b, "tiec-vn") || b.ceremonies.length === 0) },
  { key: "vn-car", label: "Xe hoa & xe đưa đón", category: "Di chuyển & lưu trú", who: "Dịch vụ cho thuê xe cưới",
    country: "VN", unit: "fixed", price: [2_000_000, 4_000_000, 8_000_000], currency: "VND", task: "script",
    keywords: ["xe cưới"],
    search: "cho thuê xe cưới", ask: ["Số giờ thuê, phụ phí quá giờ?", "Có trang trí hoa xe?"],
    when: vn },
  { key: "vn-invite", label: "Thiệp cưới", category: "Thiệp & quà cảm ơn", who: "Xưởng in thiệp cưới",
    country: "VN", unit: "invite", price: [8_000, 15_000, 35_000], currency: "VND", task: "invites",
    keywords: ["thiệp cưới"],
    search: "in thiệp cưới", ask: ["Số lượng tối thiểu, thời gian in?", "In song ngữ Việt–Nhật được không?"],
    when: vn },
  { key: "vn-rings", label: "Nhẫn cưới", category: "Nhẫn cưới", who: "Cửa hàng trang sức",
    country: "VN", unit: "fixed", price: [10_000_000, 20_000_000, 45_000_000], currency: "VND", task: "rings",
    osm: ['nwr["shop"="jewelry"]'],
    keywords: ["jewelry", "trang sức"],
    search: "nhẫn cưới", ask: ["Thời gian làm & khắc chữ?", "Bảo hành, đổi size?"],
    when: (b) => b.country === "VN" },

  // ---------------- Japan
  { key: "jp-venue", label: "Hội trường cưới / nhà hàng (挙式・披露宴)", category: "Tiệc cưới (nhà hàng)", who: "Wedding planner của hội trường (式場)", priority: "food",
    country: "JP", unit: "guest", price: [15_000, 22_000, 30_000], currency: "JPY", task: "venue",
    osm: ['nwr["amenity"="events_venue"]', 'nwr["amenity"="wedding_hall"]', 'nwr["name"~"ウェディング|ウエディング|結婚式場|wedding"]'],
    keywords: ["結婚式", "wedding"],
    search: "結婚式場", ask: ["見積もりに料理・飲物・サービス料・会場費は含まれますか？", "持ち込み料（ドレス・カメラ）はありますか？", "最低人数とキャンセル規定は？", "Có nhân viên nói tiếng Anh/Việt không?"],
    when: (b) => jp(b) && (has(b, "hiroen") || has(b, "kyoshiki") || b.country === "JP") },
  { key: "jp-photo", label: "Chụp ảnh / quay phim (撮影)", category: "Chụp ảnh & quay phim", who: "Photographer / studio (フォトスタジオ)", priority: "photo",
    country: "JP", unit: "fixed", price: [150_000, 300_000, 500_000], currency: "JPY", task: "photo",
    osm: ['nwr["craft"="photographer"]', 'nwr["shop"="photo"]'],
    keywords: ["photo studio", "フォトスタジオ"],
    search: "ウェディングフォト", ask: ["データ納品枚数と納期は？", "式場の持ち込み料は？", "前撮り（ロケ）は可能？"],
    when: jp },
  { key: "jp-dress", label: "Váy cưới & tuxedo (ドレス・タキシード)", category: "Trang phục & làm đẹp", who: "Dress shop đối tác của hội trường", priority: "attire",
    country: "JP", unit: "fixed", price: [250_000, 450_000, 800_000], currency: "JPY", task: "attire",
    osm: ['nwr["shop"~"^(wedding|bridal)$"]', 'nwr["shop"="clothes"]["name"~"(?i)ウェディングドレス|ブライダル|bridal|wedding"]'],
    keywords: ["ドレス", "bridal"],
    search: "ウェディングドレス レンタル", ask: ["Có bắt buộc thuê ở shop đối tác không?", "Số lần thử, phí sửa?"],
    when: jp },
  { key: "jp-kimono", label: "Kimono cưới (白無垢・色打掛)", category: "Trang phục & làm đẹp", who: "Cửa hàng cho thuê kimono cưới", priority: "attire",
    country: "JP", unit: "fixed", price: [150_000, 300_000, 600_000], currency: "JPY", task: "attire",
    keywords: ["着物レンタル", "kimono"],
    search: "白無垢 レンタル", ask: ["Gói gồm mặc đồ (着付け), tóc, phụ kiện?", "Chụp ảnh ở đền được không?"],
    when: (b) => jp(b) && has(b, "kyoshiki") },
  { key: "jp-hairmake", label: "Trang điểm & tóc (ヘアメイク)", category: "Trang phục & làm đẹp", who: "Hair-make artist",
    country: "JP", unit: "fixed", price: [80_000, 150_000, 250_000], currency: "JPY", task: "attire",
    osm: ['nwr["shop"="beauty"]', 'nwr["shop"="hairdresser"]["name"~"(?i)bridal|ブライダル"]'],
    keywords: ["ヘアメイク", "hair make"],
    search: "ブライダル ヘアメイク", ask: ["Có rehearsal (リハーサル) không?", "Thay kiểu tóc giữa tiệc (お色直し)?"],
    when: jp },
  { key: "jp-flowers", label: "Hoa & trang trí (装花)", category: "Trang trí & hoa", who: "Florist của hội trường", priority: "decor",
    country: "JP", unit: "fixed", price: [100_000, 220_000, 450_000], currency: "JPY", task: "decor",
    osm: ['nwr["shop"="florist"]'],
    keywords: ["florist", "花屋"],
    search: "ウェディング 装花", ask: ["Giá theo bàn khách (ゲストテーブル) và bàn chính (メインテーブル)?", "Hoa theo mùa nào rẻ hơn?"],
    when: jp },
  { key: "jp-gifts", label: "Quà đáp lễ khách (引出物・引菓子)", category: "Thiệp & quà cảm ơn", who: "Dịch vụ 引出物 (catalog gift)",
    country: "JP", unit: "guest", price: [4_000, 6_000, 9_000], currency: "JPY", task: "invites",
    keywords: ["ギフト"],
    search: "引出物 カタログギフト", ask: ["Có giao tận nhà khách không?", "Giá theo nhóm khách (thân/sếp) khác nhau?"],
    when: (b) => jp(b) && (has(b, "hiroen") || b.country === "JP") },
  { key: "jp-invite", label: "Thiệp mời (招待状)", category: "Thiệp & quà cảm ơn", who: "Xưởng in / web 招待状",
    country: "JP", unit: "invite", price: [400, 700, 1_200], currency: "JPY", task: "invites",
    search: "結婚式 招待状 手作り", ask: ["In song ngữ Nhật–Việt được không?", "Thời gian giao?"],
    when: (b) => b.country === "JP" },
  { key: "jp-rings", label: "Nhẫn cưới (結婚指輪)", category: "Nhẫn cưới", who: "Cửa hàng nhẫn cưới",
    country: "JP", unit: "fixed", price: [150_000, 250_000, 400_000], currency: "JPY", task: "rings",
    osm: ['nwr["shop"="jewelry"]'],
    keywords: ["jewelry", "ジュエリー"],
    search: "結婚指輪", ask: ["納期 (thời gian làm) bao lâu?", "Khắc chữ, đổi size miễn phí?"],
    when: (b) => b.country !== "VN" },

  // ---------------- Cross-border
  { key: "travel", label: "Vé máy bay & khách sạn cho khách đi xa", category: "Di chuyển & lưu trú", who: "Hãng bay / đại lý vé đoàn, khách sạn gần địa điểm",
    country: "VN", unit: "guest", price: [10_000_000, 14_000_000, 20_000_000], currency: "VND", task: "flights",
    osm: ['nwr["tourism"="hotel"]["stars"~"^[3-5]"]'],
    keywords: ["hotel"],
    search: "khách sạn", ask: ["Giá đoàn (group fare) cho bao nhiêu người?", "Giữ phòng theo block, huỷ trước bao lâu?"],
    when: (b) => b.guestsFromJP > 0 },
];

export const PRIORITIES = [
  { key: "photo", label: "Ảnh & phim" }, { key: "food", label: "Đồ ăn & địa điểm" }, { key: "attire", label: "Trang phục" },
  { key: "decor", label: "Trang trí & hoa" }, { key: "music", label: "Âm nhạc & MC" }, { key: "guests", label: "Chăm sóc khách" },
];

export const STYLES = [
  { key: "classic", label: "Cổ điển sang trọng", palette: ["#FBF7F0", "#E9DCC3", "#C9A86A", "#8C6A3F", "#3E3A35"], en: "elegant classic" },
  { key: "modern", label: "Tối giản hiện đại", palette: ["#FFFFFF", "#ECECEC", "#BFC5C2", "#5E6B67", "#1F2624"], en: "minimalist modern" },
  { key: "garden", label: "Vườn / ngoài trời", palette: ["#F7F5EE", "#DCE7D3", "#A7C39B", "#6E8A5E", "#3F5537"], en: "garden outdoor" },
  { key: "vintage", label: "Vintage lãng mạn", palette: ["#FBF3EE", "#EBCFC4", "#C98F86", "#8E5A53", "#4A3330"], en: "vintage romantic" },
  { key: "traditional", label: "Truyền thống Việt", palette: ["#FFF7E8", "#F3C567", "#D4442F", "#8F1D1D", "#3D1F12"], en: "vietnamese traditional red gold" },
  { key: "wa", label: "Wa-modern (和モダン)", palette: ["#F8F4EC", "#E6D3C3", "#C45A5A", "#3F5A6B", "#2B2B2B"], en: "japanese wa modern" },
];

export const DECOR_BY_STYLE: Record<string, string[]> = {
  classic: ["Cổng hoa hồng trắng", "Nến & chân nến vàng", "Khăn bàn satin", "Bảng chào mừng khung vàng", "Hoa bàn tiệc thấp"],
  modern: ["Backdrop chữ đèn LED", "Hoa đơn sắc dáng cao", "Bàn gallery khung đen", "Biển tên acrylic", "Nến trụ trắng"],
  garden: ["Cổng hoa cỏ dại", "Dây đèn bóng tròn", "Bàn gỗ dài", "Hoa đồng nội trong lọ thuỷ tinh", "Thảm cỏ lối đi"],
  vintage: ["Khung gỗ treo ảnh", "Hoa hồng phấn & baby", "Lọ thuỷ tinh cổ", "Ren & ruy băng", "Vali cũ đựng thiệp"],
  traditional: ["Cổng hoa đỏ & chữ Hỷ", "Bàn gia tiên", "Đèn lồng đỏ", "Mâm quả & tráp", "Rèm đỏ vàng"],
  wa: ["Ô giấy wagasa", "Hoa cúc & mẫu đơn", "Đèn lồng giấy", "Khăn furoshiki", "Bảng tên gỗ thư pháp"],
};

/** Photo suggestion topics: a styled search first, then the plain subject as fallback. */
const STYLE_WORD: Record<string, string> = { classic: "elegant", modern: "minimalist", garden: "garden", vintage: "vintage", traditional: "red", wa: "japanese" };
export function photoTopics(b: Brief): { key: string; label: string; q: string; base: string; cat?: string }[] {
  const w = STYLE_WORD[b.style] ?? "";
  const t = [
    { key: "dress", label: "Váy cưới", base: "wedding dress", cat: "Wedding_dresses" },
    { key: "decor", label: "Trang trí tiệc", base: "wedding decoration", cat: "Wedding_decorations" },
    { key: "bouquet", label: "Hoa cầm tay", base: "bridal bouquet", cat: "Bridal_bouquets" },
    { key: "cake", label: "Bánh cưới", base: "wedding cake", cat: "Wedding_cakes" },
  ] as { key: string; label: string; base: string; cat?: string }[];
  if (b.country !== "JP") t.splice(1, 0, { key: "aodai", label: "Áo dài cưới", base: "ao dai", cat: "Áo_dài" });
  if (b.ceremonies.includes("kyoshiki")) t.splice(1, 0, { key: "kimono", label: "Kimono cưới", base: "shiromuku" });
  return t.map((x) => ({ ...x, q: x.key === "aodai" || x.key === "kimono" ? `${x.base} wedding` : `${w} ${x.base}`.trim() }));
}

export function tierIndex(t: Tier) { return t === "tight" ? 0 : t === "mid" ? 1 : 2; }

/** Quantity for a need given the brief. */
export function quantity(n: Need, b: Brief): number {
  const all = b.guestsBride + b.guestsGroom;
  // A two-country wedding: the Japan party is for the Japan-side guests, not the whole list.
  const guests = n.country === "JP" && b.country === "both" ? (b.guestsFromJP > 0 ? b.guestsFromJP : Math.round(all * 0.3)) : all;
  if (n.key === "travel") return Math.max(0, b.guestsFromJP);
  if (n.unit === "guest") return guests;
  if (n.unit === "invite") return Math.ceil(guests / 1.8); // ~one invitation per household/couple
  return 1;
}

export function needsFor(b: Brief): Need[] { return NEEDS.filter((n) => n.when(b)); }

export function mapsSearchUrl(q: string, city: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${q} ${city}`)}`;
}

// ------------------------------------------------------------------ reception view
export interface View { key: string; label: string; premium: number; outdoor: boolean; match: RegExp; kwVN: string[]; kwJP: string[]; far: boolean }
export const VIEWS: View[] = [
  { key: "indoor", label: "Sảnh trong nhà", premium: 0, outdoor: false, far: false, kwVN: ["trung tâm hội nghị tiệc cưới"], kwJP: ["バンケット"],
    match: /hội nghị|convention|palace|sảnh|ballroom|banquet|hotel|khách sạn|ホテル|会館|バンケット|宴会/i },
  { key: "garden", label: "Sân vườn / ngoài trời", premium: 0.05, outdoor: true, far: false, kwVN: ["garden restaurant", "nhà hàng sân vườn", "garden"], kwJP: ["ガーデン", "garden"],
    match: /garden|vườn|lawn|outdoor|ngoài trời|ガーデン|庭園|テラス|terrace/i },
  { key: "sea", label: "View biển", premium: 0.2, outdoor: true, far: true, kwVN: ["beach resort", "resort biển", "seafood"], kwJP: ["オーシャン", "ベイ", "bay"],
    match: /beach|biển|sea|ocean|bay|marina|coast|海|オーシャン|ベイ|マリーナ|シーサイド/i },
  { key: "mountain", label: "View núi / đồi", premium: 0.2, outdoor: true, far: true, kwVN: ["resort", "resort núi"], kwJP: ["リゾート", "高原"],
    match: /mountain|núi|đồi|hill|highland|valley|高原|山|リゾート/i },
  { key: "river", label: "View sông / hồ", premium: 0.1, outdoor: false, far: false, kwVN: ["lakeside", "riverside", "ven hồ"], kwJP: ["リバーサイド", "riverside"],
    match: /lake|hồ |hồ$|ven hồ|river|sông|riverside|lakeside|waterfront|リバー|レイク|湖|川|水辺/i },
  { key: "rooftop", label: "Rooftop / view thành phố", premium: 0.15, outdoor: true, far: false, kwVN: ["rooftop", "sky bar"], kwJP: ["スカイ", "rooftop"],
    match: /rooftop|sky|tầng thượng|skyline|tower|スカイ|ルーフトップ|タワー/i },
];
export const isVenueNeed = (key?: string) => key === "vn-venue" || key === "jp-venue";
export const viewsOf = (text: string) => VIEWS.filter((v) => v.match.test(text)).map((v) => v.key);
export const viewPremium = (keys: string[] = []) => Math.max(0, ...keys.map((k) => VIEWS.find((v) => v.key === k)?.premium ?? 0));

// ------------------------------------------------------------------ menus & drinks
// Typical 2025–2026 packages for big cities. Reference only: each venue has its own menu.
export interface Course { id: string; country: Country; label: string; price: number; per: "table" | "guest"; dishes: string[] }
export const COURSES: Course[] = [
  { id: "vn-basic", country: "VN", label: "Tiêu chuẩn", price: 3_500_000, per: "table",
    dishes: ["Súp cua gà xé", "Gỏi ngó sen tôm thịt", "Gà luộc lá chanh", "Tôm rang muối", "Bò xào thập cẩm", "Lẩu riêu cua bắp bò", "Xôi gấc", "Hoa quả tráng miệng"] },
  { id: "vn-plus", country: "VN", label: "Nâng cao", price: 4_800_000, per: "table",
    dishes: ["Súp hải sản", "Nộm sứa", "Chả giò hải sản", "Gà hấp hành", "Tôm hấp nước dừa", "Bò Úc sốt tiêu đen", "Cá diêu hồng hấp xì dầu", "Lẩu Thái hải sản", "Xôi gấc", "Bánh flan & hoa quả"] },
  { id: "vn-premium", country: "VN", label: "Cao cấp", price: 6_500_000, per: "table",
    dishes: ["Súp vi cá giả cua", "Salad tôm hùm baby", "Cua rang me", "Bò wagyu áp chảo", "Cá song hấp kiểu Hồng Kông", "Gà ta hấp lá chanh", "Lẩu nấm hải sản", "Xôi lá dứa", "Chè hạt sen long nhãn"] },
  { id: "vn-luxury", country: "VN", label: "Khách sạn 5★", price: 9_000_000, per: "table",
    dishes: ["Khai vị 3 món kiểu Âu", "Súp bào ngư", "Tôm hùm nướng phô mai", "Bò wagyu sốt vang đỏ", "Cá tuyết hấp", "Cơm chiên hải sản", "Bánh ngọt & tráng miệng kiểu Âu"] },
  { id: "jp-casual", country: "JP", label: "カジュアル (cơ bản)", price: 12_000, per: "guest", dishes: ["前菜 Khai vị", "スープ Súp", "魚料理 Món cá", "肉料理 Món thịt", "デザート Tráng miệng", "パン・コーヒー"] },
  { id: "jp-standard", country: "JP", label: "スタンダード (tiêu chuẩn)", price: 16_000, per: "guest", dishes: ["オードブル盛り合わせ", "スープ", "魚料理", "口直し (sorbet)", "牛フィレ肉料理", "デザートビュッフェ", "パン・コーヒー"] },
  { id: "jp-wa", country: "JP", label: "和洋折衷 (Nhật–Âu)", price: 19_000, per: "guest", dishes: ["先付", "お造り (sashimi)", "椀物", "焼物 (cá tráp)", "和牛ステーキ", "寿司", "甘味"] },
  { id: "jp-premium", country: "JP", label: "プレミアム (cao cấp)", price: 21_000, per: "guest", dishes: ["季節のオードブル", "フォアグラ", "オマール海老 (tôm hùm)", "口直し", "黒毛和牛フィレ", "ウェディングデザート", "パン・コーヒー"] },
];

/** Default drinks: [id, label, unit, price, quantity per table of 10 (VN) or per guest (JP)] */
export const DRINKS: Record<Country, [string, string, string, number, number][]> = {
  VN: [
    ["beer", "Bia lon (Hà Nội / Sài Gòn)", "lon", 20_000, 18],
    ["beer-premium", "Bia Heineken / Tiger lon", "lon", 28_000, 0],
    ["soft", "Nước ngọt lon", "lon", 15_000, 8],
    ["water", "Nước suối chai", "chai", 10_000, 10],
    ["wine", "Rượu vang (chai)", "chai", 350_000, 0.5],
    ["spirit", "Rượu mạnh (chai)", "chai", 1_200_000, 0],
    ["toast", "Tháp ly & champagne khai tiệc", "gói", 1_500_000, 0],
  ],
  JP: [
    ["nomihodai", "飲み放題 tiêu chuẩn (bia, vang, nước ngọt)", "người", 3_500, 1],
    ["nomihodai-premium", "飲み放題 cao cấp (+ champagne, whisky)", "người", 5_500, 0],
    ["toast", "乾杯シャンパン (ly nâng ly)", "người", 800, 0],
    ["soft-only", "Nước ngọt free-flow (trẻ em / không uống)", "người", 1_800, 0],
  ],
};
export const SERVICE_PCT: Record<Country, number> = { VN: 8, JP: 21 };
