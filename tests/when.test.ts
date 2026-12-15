import { describe, expect, it } from "vitest";
import { changeKind, describeMove } from "../lib/changes.ts";
import { addDays, compareWhen, countdown, daysBetween, formatWhen, precision, span } from "../lib/when.ts";

describe("dates of different exactness", () => {
  it("knows how exact each one is", () => {
    expect(["2027-03-18", "2027-03", "2027-Q1", "2027-Q1/Q2", "2027", ""].map(precision)).toEqual(["day", "month", "quarter", "quarter", "year", "none"]);
  });

  it("knows the first and last day each could mean", () => {
    expect(span("2028-02")).toEqual({ start: "2028-02-01", end: "2028-02-29" }); // a leap year
    expect(span("2027-Q1/Q2")).toEqual({ start: "2027-01-01", end: "2027-06-30" });
    expect(span("2027")).toEqual({ start: "2027-01-01", end: "2027-12-31" });
    expect(span("")).toBeNull();
  });

  it("puts a vague date after everything it could still overlap with", () => {
    const mixed = ["", "2027", "2027-03", "2027-03-31", "2027-Q1", "2027-03-04", "2028-01-01"];
    expect(mixed.toSorted(compareWhen)).toEqual(["2027-03-04", "2027-03-31", "2027-03", "2027-Q1", "2027", "2028-01-01", ""]);
  });

  it("counts whole days, even across a clock change", () => {
    expect(daysBetween("2027-03-27", "2027-03-29")).toBe(2); // UK clocks go forward on the 28th
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect([0, 1, 12, -1, -3].map(countdown)).toEqual(["Today", "Tomorrow", "In 12 days", "Yesterday", "3 days ago"]);
  });

  it("writes them out in plain words", () => {
    expect(["2027-03-18", "2027-03", "2027-Q1/Q2", "2027", ""].map(formatWhen)).toEqual(["18 March 2027", "March 2027", "January to June 2027", "2027, no date yet", "No date yet"]);
  });
});

describe("how a date has moved", () => {
  it.each([
    ["2027", "2027-03-18", "dated"],
    ["", "2027", "narrowed"],
    ["2027", "2027-Q3/Q4", "narrowed"],
    ["2027-01-21", "2027-03-18", "later"],
    ["2026-12-04", "2027-Q2", "later"], // lost its day, but it has clearly slipped
    ["2027-03-18", "2027-01-21", "sooner"],
    ["2027-03-18", "2027", "undated"],
    ["2026", "", "undated"],
  ])("%s → %s is %s", (from, to, kind) => expect(changeKind(from, to)).toBe(kind));

  it("tells someone who was waiting", () => {
    expect(describeMove("2027-01-21", "2027-03-18")).toBe("Moved back from 21 January 2027");
    expect(describeMove("2027", "2027-03-18")).toBe("It has a date now");
  });
});
