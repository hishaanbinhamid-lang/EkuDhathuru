export const TZ = 'Indian/Maldives';

export const STATUS = {
  waiting: { label: 'Waiting', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  payment_due: { label: 'Trip arranged – Payment due', cls: 'bg-sky-100 text-sky-800 dark:bg-sky-500/15 dark:text-sky-300' },
  slip_uploaded: { label: 'Slip uploaded – Checking', cls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300' },
  slip_rejected: { label: 'Slip rejected', cls: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300' },
  confirmed: { label: 'Seat confirmed', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  cancelled_by_admin: { label: 'Cancelled by admin', cls: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300' },
  cancelled_by_traveler: { label: 'Cancelled', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300' },
  trip_cancelled: { label: 'Trip cancelled', cls: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300' },
  refund_due: { label: 'Refund due', cls: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300' },
  refunded: { label: 'Refunded', cls: 'bg-teal-100 text-teal-800 dark:bg-teal-500/15 dark:text-teal-300' },
  expired: { label: 'Expired', cls: 'bg-slate-200 text-slate-700 dark:bg-slate-500/20 dark:text-slate-300' },
  completed: { label: 'Completed', cls: 'bg-navy-100 text-navy-800 dark:bg-navy-500/20 dark:text-navy-100' },
  // trip statuses
  open: { label: 'Open', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  cancelled: { label: 'Cancelled', cls: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300' },
  // payment statuses
  pending: { label: 'Pending', cls: 'bg-indigo-100 text-indigo-800 dark:bg-indigo-500/15 dark:text-indigo-300' },
  approved: { label: 'Approved', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  rejected: { label: 'Rejected', cls: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300' },
  account_pending: { label: 'Waiting for approval', cls: 'bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300' },
  account_approved: { label: 'Approved', cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300' },
  account_rejected: { label: 'Not approved', cls: 'bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300' },
  due: { label: 'Due', cls: 'bg-orange-100 text-orange-800 dark:bg-orange-500/15 dark:text-orange-300' },
};

// Seats that count against a trip's capacity
export const ACTIVE_SEAT_STATUSES = ['payment_due', 'slip_uploaded', 'slip_rejected', 'confirmed'];

export const TIME_LABELS = {
  morning: 'Morning',
  afternoon: 'Afternoon',
  evening: 'Evening',
  any: 'Any time',
};

export const ATOLL_NAMES = {
  HA: 'Haa Alifu',
  HDh: 'Haa Dhaalu',
  Sh: 'Shaviyani',
  Other: 'Other',
};

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ,
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(new Date(iso));
}

export function formatTime(iso) {
  if (!iso) return '—';
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: 'numeric', minute: '2-digit', hour12: true }).format(
    new Date(iso)
  );
}

// For plain dates stored as 'YYYY-MM-DD'
export function formatDate(d) {
  if (!d) return '—';
  return new Intl.DateTimeFormat('en-GB', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(d + 'T00:00:00Z'));
}

export function formatMVR(n) {
  const num = Number(n || 0);
  return 'MVR ' + num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
}

// Today's date in the Maldives as 'YYYY-MM-DD'
export function todayMV() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date());
}

// A <input type="datetime-local"> value is Maldives time
export function localToISO(value) {
  if (!value) return null;
  return new Date(value + ':00+05:00').toISOString();
}

export function calcPrice(vesselCost, serviceFee, seats, rounding) {
  const s = Number(seats) || 0;
  if (s <= 0) return 0;
  const r = Math.max(Number(rounding) || 1, 1);
  const raw = (Number(vesselCost || 0) + Number(serviceFee || 0)) / s;
  return Math.ceil(raw / r) * r;
}

// Fishing requests have no destination; they are saved with this label
export const FISHING_LABEL = 'Fishing trip';

export function destName(req) {
  return req?.islands?.name || req?.destination_other || req?.trips?.destination || '—';
}

// Normalises a phone number to +960XXXXXXX (or keeps a full international number)
export function normalisePhone(input) {
  const raw = (input || '').trim();
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 7) return '+960' + digits;
  if (digits.length === 10 && digits.startsWith('960')) return '+' + digits;
  if (raw.startsWith('+') && digits.length >= 8) return '+' + digits;
  return null;
}

export function errorMessage(err) {
  if (!err) return '';
  const msg = err.message || String(err);
  return msg.replace(/^.*?ERROR:\s*/, '');
}

// Travelers log in with their phone number; the admin logs in with an email.
// A phone number becomes the login name 960XXXXXXX@traveler.ekudhathuru.app
export const TRAVELER_EMAIL_DOMAIN = 'traveler.ekudhathuru.app';

export function toLoginEmail(identifier) {
  const v = (identifier || '').trim().toLowerCase();
  if (v.includes('@')) return v;
  const p = normalisePhone(v);
  if (!p || !p.startsWith('+960')) return null;
  return p.slice(1) + '@' + TRAVELER_EMAIL_DOMAIN;
}

// Pick-up points. Every pick-up point can go to any island.
export const HOME_ORIGIN = 'Nellaidhoo';
export const DEFAULT_ORIGINS = ['Nellaidhoo', 'Naivaadhoo', 'Kurinbi', 'Kulhudhuffushi'];

export function routeLabel(origin, destination) {
  return `${origin || HOME_ORIGIN} → ${destination || '—'}`;
}
