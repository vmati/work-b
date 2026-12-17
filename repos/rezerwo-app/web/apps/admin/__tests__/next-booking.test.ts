import { describe, expect, it } from "vitest";
import type { Booking } from "@rezerwo/api-client";
import { nextBookingFor } from "../components/next-booking";

function booking(id: string, startsAt: string, endsAt: string, overrides: Partial<Booking> = {}): Booking {
  return { id, roomId: "1", roomName: "Wisła", office: "Warszawa", startsAt, endsAt, title: "", attendees: 0, status: "confirmed", ...overrides };
}

const now = new Date("2026-12-17T12:00:00Z");

describe("nextBookingFor", () => {
  it("picks the earliest upcoming booking even when the input is unsorted", () => {
    const later = booking("later", "2026-12-19T09:00:00Z", "2026-12-19T10:00:00Z");
    const sooner = booking("sooner", "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z");
    expect(nextBookingFor("1", [later, sooner], now)?.id).toBe("sooner");
  });

  it("treats a meeting in progress as the nearest booking", () => {
    const ongoing = booking("ongoing", "2026-12-17T11:30:00Z", "2026-12-17T12:30:00Z");
    const upcoming = booking("upcoming", "2026-12-17T13:00:00Z", "2026-12-17T14:00:00Z");
    expect(nextBookingFor("1", [upcoming, ongoing], now)?.id).toBe("ongoing");
  });

  it("ignores bookings that already ended, including one ending exactly now", () => {
    const ended = booking("ended", "2026-12-17T09:00:00Z", "2026-12-17T10:00:00Z");
    const endingNow = booking("ending-now", "2026-12-17T11:00:00Z", "2026-12-17T12:00:00Z");
    expect(nextBookingFor("1", [ended, endingNow], now)).toBeNull();
  });

  it("skips cancelled bookings and falls back to the next confirmed one", () => {
    const cancelled = booking("cancelled", "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z", { status: "cancelled" });
    const confirmed = booking("confirmed", "2026-12-19T11:00:00Z", "2026-12-19T12:00:00Z");
    expect(nextBookingFor("1", [cancelled, confirmed], now)?.id).toBe("confirmed");
  });

  it("matches bookings by room id only", () => {
    const otherRoom = booking("other", "2026-12-18T09:00:00Z", "2026-12-18T10:00:00Z", { roomId: "2" });
    expect(nextBookingFor("1", [otherRoom], now)).toBeNull();
    expect(nextBookingFor("2", [otherRoom], now)?.id).toBe("other");
  });

  it("compares instants, not strings, across UTC offsets", () => {
    const offsetLater = booking("offset", "2026-12-18T09:30:00+00:00", "2026-12-18T10:30:00+00:00");
    const zuluSooner = booking("zulu", "2026-12-18T09:00:00.000Z", "2026-12-18T10:00:00.000Z");
    expect(nextBookingFor("1", [offsetLater, zuluSooner], now)?.id).toBe("zulu");
  });

  it("returns null for a room without bookings", () => { expect(nextBookingFor("1", [], now)).toBeNull(); });
});
