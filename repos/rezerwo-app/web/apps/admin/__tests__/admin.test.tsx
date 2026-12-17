import React from "react";
import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Booking, Room } from "@rezerwo/api-client";
import AdminPage from "../components/AdminPage";

const data = vi.hoisted(() => ({ rooms: null as Room[] | null, bookings: null as Booking[] | null }));
vi.mock("@rezerwo/api-client", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@rezerwo/api-client")>();
  return {
    ...actual,
    getRooms: async () => data.rooms ?? actual.sampleRooms,
    getBookings: async () => data.bookings ?? actual.sampleBookings,
  };
});

function roomsTable() {
  return within(screen.getByRole("heading", { name: "Sale biura" }).closest("section")!).getByRole("table");
}
function nextBookingCell(room: string) {
  const row = within(roomsTable()).getByRole("row", { name: new RegExp(room) });
  const cells = within(row).getAllByRole("cell");
  return cells[cells.length - 1];
}

beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"] }); });
afterEach(() => { vi.useRealTimers(); data.rooms = null; data.bookings = null; });

describe("admin page", () => {
  it("shows the two manager screens", () => { render(<AdminPage />); expect(screen.getByRole("heading", { name: "Sale biura" })).toBeInTheDocument(); expect(screen.getByRole("heading", { name: "Rezerwacje biura" })).toBeInTheDocument(); });

  it("adds the nearest booking as the last rooms column and keeps the other columns", async () => {
    vi.setSystemTime(new Date("2026-11-23T09:30:00Z"));
    render(<AdminPage />);
    await within(roomsTable()).findByRole("row", { name: /Wisła/ });
    expect(within(roomsTable()).getAllByRole("columnheader").map((cell) => cell.textContent)).toEqual(["Sala", "Pojemność", "Stawka", "Wyposażenie", "Najbliższa rezerwacja"]);
    const wisla = within(within(roomsTable()).getByRole("row", { name: /Wisła/ })).getAllByRole("cell").map((cell) => cell.textContent);
    expect(wisla).toEqual(["Wisła", "12 os.", "120 zł/h", "projektorwideokonferencjatablica", "23 lis, 10:00–11:00"]);
    expect(nextBookingCell("Narew")).toHaveTextContent("24 lis, 12:00–13:00");
    expect(nextBookingCell("Odra")).toHaveTextContent("brak");
    expect(nextBookingCell("Pilica")).toHaveTextContent("brak");

    fireEvent.click(screen.getByRole("button", { name: "Lizbona" }));
    expect(nextBookingCell("Tejo")).toHaveTextContent("23 lis, 13:00–14:30");
    expect(nextBookingCell("Douro")).toHaveTextContent("25 lis, 10:00–11:00");
    expect(nextBookingCell("Sado")).toHaveTextContent("brak");
  });

  it("keeps the moment the panel was opened when switching offices", async () => {
    vi.setSystemTime(new Date("2026-11-23T09:30:00Z"));
    render(<AdminPage />);
    await waitFor(() => expect(nextBookingCell("Wisła")).toHaveTextContent("23 lis, 10:00–11:00"));
    vi.setSystemTime(new Date("2026-11-26T00:00:00Z"));
    fireEvent.click(screen.getByRole("button", { name: "Lizbona" }));
    fireEvent.click(screen.getByRole("button", { name: "Warszawa" }));
    expect(nextBookingCell("Wisła")).toHaveTextContent("23 lis, 10:00–11:00");
  });

  it("uses confirmed API bookings, including ones without a title, in each office's time zone", async () => {
    vi.setSystemTime(new Date("2026-12-17T12:00:00Z"));
    data.rooms = [
      { id: "1", name: "Wisła", office: "Warszawa", capacity: 12, equipment: null, hourlyRateMinor: 0, weeklyBookingCount: 0 },
      { id: "2", name: "Odra", office: "Warszawa", capacity: 8, equipment: null, hourlyRateMinor: 0, weeklyBookingCount: 0 },
      { id: "7", name: "Tejo", office: "Lizbona", capacity: 10, equipment: null, hourlyRateMinor: 0, weeklyBookingCount: 0 },
    ];
    const restricted = { title: "", attendees: 0 };
    data.bookings = [
      { id: "11", roomId: "1", roomName: "Wisła", office: "Warszawa", startsAt: "2026-12-19T11:00:00+00:00", endsAt: "2026-12-19T12:00:00+00:00", status: "confirmed", ...restricted },
      { id: "10", roomId: "1", roomName: "Wisła", office: "Warszawa", startsAt: "2026-12-18T09:00:00+00:00", endsAt: "2026-12-18T10:00:00+00:00", status: "cancelled", ...restricted },
      { id: "12", roomId: "7", roomName: "Tejo", office: "Lizbona", startsAt: "2026-12-18T10:00:00+00:00", endsAt: "2026-12-18T11:00:00+00:00", status: "confirmed", ...restricted },
    ];
    render(<AdminPage />);
    await waitFor(() => expect(nextBookingCell("Wisła")).toHaveTextContent("19 gru, 12:00–13:00"));
    expect(nextBookingCell("Odra")).toHaveTextContent("brak");
    fireEvent.click(screen.getByRole("button", { name: "Lizbona" }));
    expect(nextBookingCell("Tejo")).toHaveTextContent("18 gru, 10:00–11:00");
  });
});
