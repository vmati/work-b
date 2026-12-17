import type { Booking } from "@rezerwo/api-client";

/**
 * The room's nearest booking: a confirmed booking that has not ended yet, with the earliest start.
 * A meeting in progress still counts. Cancelled bookings are ignored.
 */
export function nextBookingFor(roomId: string, bookings: readonly Booking[], now: Date): Booking | null {
  const nowMs = now.getTime();
  let nearest: Booking | null = null;
  let nearestStart = Number.POSITIVE_INFINITY;
  for (const booking of bookings) {
    if (booking.roomId !== roomId || booking.status !== "confirmed") continue;
    if (Date.parse(booking.endsAt) <= nowMs) continue;
    const start = Date.parse(booking.startsAt);
    if (start < nearestStart) { nearest = booking; nearestStart = start; }
  }
  return nearest;
}
