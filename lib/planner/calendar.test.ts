import { describe, expect, it } from "vitest";
import { calendarForPlan } from "./calendar";
import { emptyData } from "./logic";
import { defaultBrief, generatePlan } from "./generate";
describe("calendar export", () => {
  it("exports unpaid deadlines as stable all-day events and escapes text", () => {
    const d = generatePlan(emptyData(), { ...defaultBrief(), date: "2099-10-10", cityVN: "Sample City" }, "2099-01-01");
    d.tasks = [{ ...d.tasks[0], id: "one", title: "A, B; C", dueDate: "2099-10-10" }, { ...d.tasks[1], id: "done", status: "done" }];
    d.budget[0].payments = [{ id: "unpaid", label: "Deposit", amount: 100, dueDate: "2099-10-01", paidDate: null }, { id: "paid", label: "Paid", amount: 100, dueDate: "2099-10-02", paidDate: "2099-10-02" }];
    const result = calendarForPlan(d, new Date("2099-01-01T00:00:00Z"));
    expect(result).toContain("UID:task-one@wedding-planner");
    expect(result).toContain("SUMMARY:A\\, B\\; C");
    expect(result).toContain("DTSTART;VALUE=DATE:20991010");
    expect(result).toContain("DTEND;VALUE=DATE:20991011");
    expect(result.match(/BEGIN:VEVENT/g)).toHaveLength(2);
    expect(result).not.toContain("UID:task-done");
    expect(result.split("\r\n").every((line) => new TextEncoder().encode(line).length <= 75)).toBe(true);
  });
});
