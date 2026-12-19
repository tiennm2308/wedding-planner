export type Currency = "VND" | "JPY";
export type Country = "VN" | "JP";
export type Side = "bride" | "groom" | "both";
export type TaskStatus = "todo" | "doing" | "done";

export interface Money { amount: number; currency: Currency } // integer, 0 decimals for VND/JPY

export interface Ceremony {
  id: string; kind: string; name: string; date: string; time: string;
  location: string; country: Country; guests: number;
}

export interface WeddingProfile {
  partnerA: string; partnerB: string; weddingDate: string; // ISO date of the main ceremony
  timezone: string; city: string; guestTarget: number;
  budgetTotal: number; budgetCurrency: Currency; displayCurrency: Currency;
  fx: { jpyToVnd: number; date: string; source: string } | null; // manual, dated rate
  ceremonies: Ceremony[]; createdAt: string;
}

export interface TimelineTask {
  id: string; title: string; detail: string; phase: string; category: string;
  dueDate: string; status: TaskStatus; owner: string; milestone: boolean;
  durationDays: number; dependsOn: string[]; notes: string; auto?: boolean; templateKey?: string;
}

export interface MenuDrink { id: string; label: string; unit: string; price: number; qty: number }
export interface MenuChoice {
  enabled: boolean; courseId: string; coursePrice: number;
  units: number;              // tables of 10 (VN) or guests (JP)
  drinks: MenuDrink[]; servicePct: number;
}

export interface Payment { id: string; label: string; amount: number; dueDate: string; paidDate: string | null }

export interface BudgetItem {
  id: string; category: string; name: string; currency: Currency;
  estimate: number; contract: number; vendorId: string | null; payments: Payment[]; notes: string;
  need?: string; low?: number; high?: number; auto?: boolean;
  included?: boolean; // false = left out of the total (unticked on the plan page)
  menu?: MenuChoice;  // venue only: chosen course + drinks; replaces the per-guest estimate when enabled
}

export interface Guest {
  id: string; name: string; side: Side; group: string; country: Country; partySize: number;
  rsvp: "pending" | "yes" | "no"; phone: string; dietary: string; tableId: string | null;
  invited: boolean; giftAmount: number; giftCurrency: Currency; thanked: boolean; notes: string;
}

export interface SeatTable { id: string; name: string; capacity: number; event: string; auto?: boolean }

export type VendorStatus = "research" | "contacted" | "quoted" | "booked" | "paid";
export interface Vendor {
  id: string; type: string; name: string; contact: string; status: VendorStatus;
  quote: number; currency: Currency; rating: number; contractUrl: string; notes: string;
  // Filled by the plan generator / public-map discovery (all optional for older data)
  need?: string; phone?: string; website?: string; address?: string; mapUrl?: string;
  source?: "osm" | "manual"; distanceKm?: number; auto?: boolean;
  estimate?: number; segment?: "high" | "mid" | "low"; why?: string; // segment-based estimate (not a quote)
  stars?: number;   // official hotel classification from OpenStreetMap (not a review score)
  views?: string[]; // reception settings matched from the name/tags (sea, garden, …)
}

export interface Venue {
  id: string; name: string; city: string; country: Country; capacity: number;
  pricePerGuest: number; fixedCost: number; currency: Currency;
  scores: Record<string, number>; pros: string; cons: string; selected: boolean;
}

export interface MoodItem { id: string; url: string; tag: string; note: string }
export interface DecorItem { id: string; name: string; qty: number; owner: string; done: boolean; auto?: boolean }
export interface Concept { theme: string; style: string; palette: string[]; mood: MoodItem[]; decor: DecorItem[]; notes: string }

export interface DayItem { id: string; ceremonyId: string; start: string; end: string; title: string; location: string; owner: string; notes: string; auto?: boolean }

export interface Trip { id: string; who: string; people: number; from: string; to: string; flight: string; depart: string; arrive: string; pickup: boolean; status: "planning" | "booked" | "done"; notes: string; auto?: boolean }
export interface Hotel { id: string; name: string; city: string; checkIn: string; checkOut: string; rooms: number; guests: string; booked: boolean; auto?: boolean }

export interface Risk { id: string; title: string; category: string; likelihood: number; impact: number; mitigation: string; contingency: string; owner: string; status: "open" | "watch" | "closed"; auto?: boolean }

export interface Invitation { headline: string; message: string; hostsA: string; hostsB: string; rsvpBy: string; dress: string; style: "classic" | "floral" | "modern" }

export interface GiftItem { id: string; from: string; item: string; thanked: boolean }

/** The few answers the couple gives; everything else is generated from them. */
export interface Brief {
  partnerA: string; partnerB: string;
  date: string;            // ISO date; when unknown, the 15th of the chosen month
  dateFlexible: boolean;   // true = only the month is decided
  country: "VN" | "JP" | "both";
  cityVN: string; cityJP: string;
  guestsBride: number; guestsGroom: number; guestsFromJP: number;
  budget: number; currency: Currency; tier: "tight" | "mid" | "comfort";
  style: string; priorities: string[]; ceremonies: string[];
  views?: string[];        // preferred reception settings: indoor, garden, sea, mountain, river, rooftop
}

export interface PhotoOption { id: string; topic: string; thumb: string; url: string; title: string; creator: string; license: string; landing: string }

export interface Suggestions {
  generatedAt: string;
  photos: Record<string, PhotoOption[]>;          // topic -> 3–4 options
  picked: Record<string, string>;                 // topic -> PhotoOption.id
  discovery: { city: string; at: string; status: "ok" | "partial" | "failed"; note: string }[];
}

export interface PlannerData {
  version: 1; profile: WeddingProfile | null; tasks: TimelineTask[]; budget: BudgetItem[];
  guests: Guest[]; tables: SeatTable[]; vendors: Vendor[]; venues: Venue[]; venueWeights: Record<string, number>;
  concept: Concept; day: DayItem[]; trips: Trip[]; hotels: Hotel[]; risks: Risk[];
  invitation: Invitation; gifts: GiftItem[]; postChecklist: { id: string; title: string; done: boolean }[];
  brief?: Brief; suggestions?: Suggestions;
}
