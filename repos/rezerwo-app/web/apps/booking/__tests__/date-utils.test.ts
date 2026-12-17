import { describe, expect, it } from "vitest";
import { formatBookingRange, formatBookingSlot, formatBookingTime, toOfficeDate } from "@rezerwo/date-utils";
describe("booking date utilities", () => {
  it("formats a booking time and range", () => {
    expect(formatBookingTime("2026-01-15T13:00:00.000Z")).toMatch(/13:00|14:00/);
    expect(formatBookingRange("2026-01-15T13:00:00.000Z", "2026-01-15T14:30:00.000Z")).toMatch(/13:00|14:00/);
  });
  it("converts a timestamp to the office calendar date", () => { expect(toOfficeDate("2026-01-15T23:30:00.000Z", "Europe/Warsaw")).toBe("2026-01-16"); });
});

describe("formatBookingSlot", () => {
  it("formats day and hours in the office time zone, not the machine's", () => {
    expect(formatBookingSlot("2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z", "Europe/Warsaw")).toBe("18 gru, 10:00–11:00");
    expect(formatBookingSlot("2026-12-18T09:00:00+00:00", "2026-12-18T10:00:00+00:00", "Europe/Lisbon")).toBe("18 gru, 09:00–10:00");
  });

  it("uses the office calendar day near midnight", () => {
    expect(formatBookingSlot("2026-12-18T23:30:00Z", "2026-12-19T00:30:00Z", "Europe/Warsaw")).toBe("19 gru, 00:30–01:30");
    expect(formatBookingSlot("2026-12-18T23:30:00Z", "2026-12-19T00:30:00Z", "Europe/Lisbon")).toBe("18 gru, 23:30–00:30");
  });

  it("follows daylight saving time changes", () => {
    expect(formatBookingSlot("2027-03-27T09:00:00Z", "2027-03-27T10:00:00Z", "Europe/Warsaw")).toBe("27 mar, 10:00–11:00");
    expect(formatBookingSlot("2027-03-28T09:00:00Z", "2027-03-28T10:00:00Z", "Europe/Warsaw")).toBe("28 mar, 11:00–12:00");
    expect(formatBookingSlot("2027-03-28T00:30:00Z", "2027-03-28T01:30:00Z", "Europe/Lisbon")).toBe("28 mar, 00:30–02:30");
  });
});
