// Draft SMS messages for the admin to copy and send to travelers.
// Plain functions (no React) so both server and client code can use them.

const TZ = 'Indian/Maldives';
const SIGN = '- Eku Dhathuru';

function dt(iso) {
  if (!iso) return '';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hour12: true,
  }).format(new Date(iso));
}

function d(dateStr) {
  if (!dateStr) return '';
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'short' }).format(
    new Date(dateStr + 'T00:00:00Z')
  );
}

function mvr(n) {
  return 'MVR ' + Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

// Collects only the fields a message needs, so pages can pass a small object.
export function messageCtx({ request, trip, profile, settings, refund, payment }) {
  const t = trip || request?.trips || null;
  const p = profile || request?.profiles || null;
  return {
    requestId: request?.id || null,
    status: request?.status || null,
    name: (p?.full_name || '').split(' ')[0] || 'there',
    phone: p?.contact_number || (p?.phone ? String(p.phone).slice(-7) : ''),
    code: request?.booking_code || '',
    origin: t?.origin || request?.origin || 'Nellaidhoo',
    destination: request?.islands?.name || request?.destination_other || t?.destination || '',
    kind: request?.kind || t?.kind || 'travel',
    travelDate: request?.travel_date || null,
    seats: request?.seats || 0,
    reason: request?.cancel_reason || null,
    tripId: t?.id || request?.trip_id || null,
    departure: t?.departure_at || null,
    returnAt: t?.return_at || null,
    meeting: t?.meeting_point || '',
    vessel: t?.vessel_name || '',
    price: t?.price_per_seat || 0,
    deadline: t?.payment_deadline || null,
    tripStatus: t?.status || null,
    tripReason: t?.cancel_reason || null,
    rejectReason: payment?.reject_reason || null,
    refundAmount: refund?.amount ?? null,
    accountStatus: p?.status || null,
    bmlName: settings?.bml_account_name || '',
    bmlNumber: settings?.bml_account_number || '',
    contact: settings?.contact_number || '',
  };
}

// Returns the draft text for a request status (or an account status with kind 'account').
export function buildMessage(status, c, siteUrl = '') {
  const tripLink = c.requestId ? `${siteUrl}/my-trips/${c.requestId}` : `${siteUrl}/my-trips`;
  const when = c.departure ? dt(c.departure) : d(c.travelDate);
  const total = mvr(Number(c.price) * Number(c.seats || 0));
  const reason = (r) => (r ? ` (${r})` : '');
  const contactLine = c.contact ? ` Questions: ${c.contact}.` : '';

  switch (status) {
    case 'waiting':
      return `Hi ${c.name}, we received your Eku Dhathuru request ${c.code} for ${c.origin} to ${c.destination} on ${d(c.travelDate)}. We will let you know when the trip is arranged. ${SIGN}`;
    case 'payment_due':
      return `Hi ${c.name}, your trip is arranged! ${c.origin} to ${c.destination}, ${when}${c.vessel ? `, vessel ${c.vessel}` : ''}. Meeting point: ${c.meeting}. Amount: ${total} for ${c.seats} seat(s). Please transfer to BML ${c.bmlName} ${c.bmlNumber} (remarks ${c.code}) and upload the slip before ${dt(c.deadline)}: ${tripLink} ${c.kind === 'fishing' ? 'Fishing gear provided. The catch is shared equally by the group. Weather cancellations get a full refund. ' : ''}Please note: seats cannot be cancelled once the trip is arranged. ${SIGN}`;
    case 'slip_uploaded':
      return `Hi ${c.name}, we received your payment slip for ${c.code}. We will confirm your seat shortly. ${SIGN}`;
    case 'slip_rejected':
      return `Hi ${c.name}, your payment slip for ${c.code} was not accepted${reason(c.rejectReason)}. Please upload a new slip before ${dt(c.deadline)}: ${tripLink} ${SIGN}`;
    case 'confirmed':
      return `Hi ${c.name}, your seat is confirmed. Booking ${c.code}: ${c.origin} to ${c.destination}, ${when}. Please be at ${c.meeting} 15 minutes early and show your booking code. ${SIGN}`;
    case 'cancelled_by_traveler':
      return `Hi ${c.name}, your request ${c.code} to ${c.destination} has been cancelled as you asked.${contactLine} ${SIGN}`;
    case 'cancelled_by_admin':
      return `Hi ${c.name}, sorry, we could not arrange the trip to ${c.destination} on ${when}${reason(c.reason)}. Your request ${c.code} has been cancelled. You can request another day here: ${siteUrl}/request ${SIGN}`;
    case 'trip_cancelled':
      return `Hi ${c.name}, sorry, the trip to ${c.destination} on ${when} has been cancelled${reason(c.tripReason)}. You have not been charged.${contactLine} ${SIGN}`;
    case 'refund_due':
      return `Hi ${c.name}, your booking ${c.code} to ${c.destination} on ${when} has been cancelled${reason(c.tripReason || c.reason)}. Your refund of ${mvr(c.refundAmount ?? Number(c.price) * Number(c.seats || 0))} will be sent to you soon. ${SIGN}`;
    case 'refunded':
      return `Hi ${c.name}, your refund of ${mvr(c.refundAmount ?? Number(c.price) * Number(c.seats || 0))} for ${c.code} has been sent to your account. Thank you. ${SIGN}`;
    case 'expired':
      return c.tripId
        ? `Hi ${c.name}, the payment deadline for ${c.code} has passed, so the seat was released.${contactLine || ' Contact us if you still want to travel.'} ${SIGN}`
        : `Hi ${c.name}, sorry, we could not arrange a trip to ${c.destination} on ${d(c.travelDate)}. You can request another day here: ${siteUrl}/request ${SIGN}`;
    case 'completed':
      return `Thank you for travelling with Eku Dhathuru, ${c.name}! We hope to see you again soon. ${SIGN}`;
    case 'account_pending':
      return `Hi ${c.name}, thank you for registering with Eku Dhathuru. We will approve your account soon. ${SIGN}`;
    case 'account_approved':
      return `Hi ${c.name}, your Eku Dhathuru account is approved. Log in with your phone number to request a seat: ${siteUrl}/login ${SIGN}`;
    case 'account_rejected':
      return `Hi ${c.name}, sorry, we could not approve your Eku Dhathuru account.${contactLine} ${SIGN}`;
    default:
      return `Hi ${c.name}, an update on your Eku Dhathuru booking ${c.code}: ${tripLink} ${SIGN}`;
  }
}

export const MESSAGE_LABELS = {
  waiting: 'Request received',
  payment_due: 'Trip arranged – please pay',
  slip_uploaded: 'Slip received',
  slip_rejected: 'Slip rejected',
  confirmed: 'Seat confirmed',
  cancelled_by_traveler: 'Cancelled by traveler',
  cancelled_by_admin: 'Cancelled – not enough travelers',
  trip_cancelled: 'Trip cancelled',
  refund_due: 'Refund coming',
  refunded: 'Refund sent',
  expired: 'Expired',
  completed: 'Thank you',
  account_pending: 'Registration received',
  account_approved: 'Account approved',
  account_rejected: 'Account not approved',
};

// Build the message context straight from a trip_requests row that includes
// islands, profiles, trips, payments and refunds.
export function ctxFromRequest(r, settings) {
  const payments = [...(r.payments || [])].sort((a, b) => String(b.created_at).localeCompare(String(a.created_at)));
  const rejected = payments.find((p) => p.status === 'rejected');
  const refund = (r.refunds || [])[0];
  return messageCtx({ request: r, trip: r.trips, profile: r.profiles, settings, refund, payment: rejected });
}
