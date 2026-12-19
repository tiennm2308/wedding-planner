import { addDays } from "./logic";
import { validIsoDate } from "./generate";
import type { PlannerData } from "./types";

const escapeText = (s: string) => s.replace(/\\/g, "\\\\").replace(/\r?\n|\r/g, "\\n").replace(/,/g, "\\,").replace(/;/g, "\\;");
const dateValue = (s: string) => s.replace(/-/g, "");

/** Fold at 75 UTF-8 octets, never splitting a multibyte character. */
function fold(line: string): string {
  const encoder = new TextEncoder();
  let current = "", length = 0;
  const result: string[] = [];
  for (const ch of line) {
    const bytes = encoder.encode(ch).length;
    if (length + bytes > 75) { result.push(current); current = " "; length = 1; }
    current += ch; length += bytes;
  }
  result.push(current);
  return result.join("\r\n");
}

/** Local file export only: no permission, upload or calendar account required. */
export function calendarForPlan(data: PlannerData, now = new Date()): string {
  const stamp = now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wedding Planner//Deadlines//VI", "CALSCALE:GREGORIAN"];
  const event = (id: string, day: string, title: string, detail: string) => {
    if (!validIsoDate(day)) return;
    lines.push("BEGIN:VEVENT", "UID:" + escapeText(id) + "@wedding-planner", "DTSTAMP:" + stamp,
      "DTSTART;VALUE=DATE:" + dateValue(day), "DTEND;VALUE=DATE:" + dateValue(addDays(day, 1)),
      "SUMMARY:" + escapeText(title), "DESCRIPTION:" + escapeText(detail), "END:VEVENT");
  };
  const tentative = data.brief?.dateFlexible ? "Mốc dự kiến, chưa chốt ngày cưới. " : "";
  for (const task of data.tasks) if (task.status !== "done")
    event("task-" + task.id, task.dueDate, task.title, tentative + task.detail);
  for (const item of data.budget) for (const payment of item.payments) if (!payment.paidDate)
    event("payment-" + item.id + "-" + payment.id, payment.dueDate, "Thanh toán: " + item.name + " (" + payment.label + ")", payment.amount + " " + item.currency);
  lines.push("END:VCALENDAR");
  return lines.map(fold).join("\r\n") + "\r\n";
}
