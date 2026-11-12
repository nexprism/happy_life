/**
 * Join Community is for paid webinar/event registrants (builder funnel → event record),
 * not for course enrollments alone.
 */

function parsePrice(value) {
  const n = parseFloat(String(value ?? 0));
  return Number.isFinite(n) ? n : 0;
}

export function isEligibleForWhatsappCommunity(events) {
  if (!Array.isArray(events) || events.length === 0) return false;

  return events.some((evt) => {
    const ticket = evt.ticket;
    if (!ticket || ticket.status === 'cancelled') return false;

    const price = parsePrice(ticket.ticketPrice ?? evt.price);
    if (price <= 0) return false;

    return true;
  });
}
