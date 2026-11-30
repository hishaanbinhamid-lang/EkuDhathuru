# PRD — Eku Dhathuru

**Version:** 1.3 (draft)
**Owner:** Hamid
**Date:** 30 November 2026
**Language:** English
**Status:** Ready for review

---

## 1. Overview

**Eku Dhathuru** ("travel together") is a website where people from Hdh. Nellaidhoo can request a seat to travel to a nearby island. Today, when the ferry is cancelled or full, people have to call around or post on social media to find out who else is travelling to Kulhudhuffushi. Eku Dhathuru collects those requests in one place.

When enough people want to travel on the same route and date, Hamid (the admin) books a local vessel, arranges the trip and publishes the details. Travelers then see the trip details and the amount to pay, pay by BML transfer, upload the payment slip, and their seat is confirmed once the admin checks the slip.

## 2. Problem

- Ferries are often cancelled or full.
- There is no single place to see who is travelling where and when.
- People rely on phone calls and social media posts, which is slow and unreliable.
- Hiring a vessel alone is too expensive for one person; sharing the cost needs coordination.

## 3. Goals

1. Let travelers request a seat in under 2 minutes from a phone.
2. Give the admin a clear view of demand per destination and date.
3. Let the admin arrange a trip and automatically calculate the price per seat.
4. Handle payment slips and seat confirmation without phone calls.
5. Let travelers always check the status of their request on the site.

### Out of scope (v1)
- Online card payments / payment gateway
- SMS, email or WhatsApp notifications (status is shown on the site only)
- Cargo / goods booking
- Multiple admins or vessel-owner accounts
- Dhivehi language
- Mobile app (the site will be mobile-first instead)

## 4. Users

| User | Description |
|---|---|
| **Traveler** | A person from Nellaidhoo (or visiting) who wants to go to a nearby island. Uses a phone, logs in with phone number. |
| **Admin (Hamid)** | Reviews requests, books vessels, arranges trips, sets vessel cost, checks payment slips, confirms seats, handles cancellations and refunds. |

## 5. Key decisions

| Topic | Decision |
|---|---|
| Sign up / login | Phone number + one-time SMS code (OTP), sent with **Twilio** |
| Traveler details | Full name, address and contact number only (no ID card number) |
| Children's fare | Infants **under 1 year: free** (no seat charged); everyone else pays the adult fare |
| Payment deadline | Traveler must pay and upload the slip **at least 2 hours before departure** |
| Contact number | 7437779 |
| Payment account | BML — Account name: **Hamid Rasheed**, Account number: **7703243837101** |
| Notifications | On the site only ("My Trips" page with status) |
| Trip type | One-way and return |
| Starting point | Always **Hdh. Nellaidhoo** (fixed) |
| Destination | Pick from the island list (all islands of Haa Alifu, Haa Dhaalu and Shaviyani — see section 15), grouped by atoll with search, or choose "Other" and type the island |
| Pricing | Auto-split: vessel hire cost (+ optional service fee) ÷ number of travelers |
| Payment | BML bank transfer only; traveler uploads slip |
| Not enough travelers | Admin decides manually: arrange anyway or cancel |
| Refunds | Traveler can cancel and get a refund up to a cut-off time before departure (default 24 hours, admin can change) |
| Language | English |
| Theme | Navy blue main colour, day/night mode toggle at the top |

## 6. User flow

### 6.1 Traveler

1. Opens the site → sees the home page with "Request a seat" button and open trips.
2. Logs in with phone number → enters SMS code.
   - First time: enters full name, address and contact number (no ID card number is collected).
3. Fills the **trip request form**:
   - From: Hdh. Nellaidhoo (fixed, not editable)
   - To: list of islands or "Other" (free text)
   - Travel date
   - Preferred time: Morning / Afternoon / Evening / Any
   - Number of seats (e.g. 1–10, for family members; children aged 1 and over count as a seat)
   - Number of infants under 1 year (free, no seat charged)
   - Trip type: One-way or Return
     - If Return: return date and preferred return time
   - Note (optional, e.g. "carrying a large bag")
4. Submits → request status = **Waiting**.
5. Can see how many other people have requested the same destination and date (count only, no names) — encourages more sign-ups.
6. When the admin arranges a trip, the request moves to **Trip arranged – Payment due** and shows:
   - Vessel name, departure date, time and meeting point (jetty)
   - Return details (if return trip)
   - Price per seat and total to pay
   - BML account to transfer to: **Hamid Rasheed — 7703243837101**
   - Payment deadline: **2 hours before departure** (shown as an exact time with a countdown)
7. Traveler pays by BML transfer and **uploads the slip** (image or PDF) → status = **Slip uploaded – Checking**.
8. Admin approves → status = **Seat confirmed**. Traveler sees a confirmation with a booking code.
   - If the slip is rejected, status = **Slip rejected** with the admin's reason; traveler can upload again.
9. Traveler can cancel:
   - Before paying: anytime, no charge.
   - After paying, before the cut-off: refund requested → admin processes refund.
   - After the cut-off: cancel allowed but no refund (clearly warned before confirming).

### 6.2 Admin

1. Logs in to the admin panel.
2. **Demand board**: requests grouped by destination + date + preferred time, showing number of seats requested.
3. Selects a group of requests → **Arrange trip**:
   - Vessel name, captain/contact number, capacity
   - Departure date, time, meeting point
   - Return date/time (if applicable)
   - Vessel hire cost (MVR)
   - Service fee (MVR, optional)
   - Payment deadline is set automatically to 2 hours before departure
4. The site calculates **price per seat** (see section 7) and shows it before publishing.
5. Publishes the trip → selected requests move to "Payment due".
6. **Payment review**: sees uploaded slips, opens the image, approves or rejects with a reason.
   - The 2-hour payment deadline gives the admin time to check late slips before departure; slips can also be approved from a phone.
7. **Trip passenger list**: confirmed travelers with name, address, phone, seats and infants; can print / download for the vessel captain.
8. Can **cancel a trip** (with a reason) → all travelers see "Trip cancelled"; paid travelers are marked "Refund due".
9. Marks refunds as **Refunded** after sending money back.
10. Manages settings: island list, BML account details, contact number, refund cut-off hours, payment deadline (default 2 hours before departure), default service fee.

## 7. Pricing logic

```
price per seat = (vessel hire cost + service fee) ÷ total seats in the trip
```

- **Infants under 1 year are free** and are not counted in "total seats". Children aged 1 and over pay the same as adults.
- Rounded **up** to the nearest MVR 5 (configurable) so there is no shortfall.
- Price is **fixed when the trip is published**. If someone drops out later, other travelers' price does not change (the admin covers the difference or fills the seat).
- Admin can add more waiting requests to an already-arranged trip if seats remain; the price stays the same for everyone.
- Admin can override the price per seat manually if needed.

**Example:** vessel MVR 3,000 + fee MVR 200 = MVR 3,200 ÷ 12 seats = 266.67 → **MVR 270 per seat**.

## 8. Request & seat statuses

| Status | Meaning |
|---|---|
| Waiting | Request submitted, no trip yet |
| Trip arranged – Payment due | Trip published, traveler must pay |
| Slip uploaded – Checking | Waiting for admin to check the slip |
| Slip rejected | Admin rejected the slip; upload again |
| Seat confirmed | Paid and approved |
| Cancelled by traveler | Traveler cancelled |
| Trip cancelled | Admin cancelled the trip |
| Refund due | Paid, eligible for refund |
| Refunded | Refund sent |
| Expired | No slip uploaded by 2 hours before departure (seat released), or travel date passed with no trip |
| Completed | Trip done |

## 9. Pages

### Public / traveler
1. **Home** — hero with "Request a seat", how it works (4 steps), open trips with seats left, demand counter ("12 people want to go to Kulhudhuffushi on 5 Dec").
2. **Login** — phone number + SMS code.
3. **Request a seat** — the trip request form.
4. **My Trips** — all requests with status, trip details, amount, slip upload, cancel button.
5. **Trip details** — one trip: vessel, times, meeting point, price, payment instructions, booking code.
6. **Profile** — full name, address, contact number.
7. **How it works / FAQ** — process, payment, refund rules.
8. **Contact** — phone 7437779 (tap to call), Viber/WhatsApp link.

### Admin
1. **Dashboard** — counts: waiting requests, payment due, slips to check, upcoming trips, refunds due.
2. **Demand board** — grouped requests.
3. **Trips** — list, create, edit, cancel, passenger list (print/download).
4. **Payments** — slip review queue.
5. **Refunds** — refund queue.
6. **Travelers** — list, search by name/phone.
7. **Settings** — islands, BML details, cut-off hours, service fee, rounding.

## 10. Design

- **Main colour:** navy blue (e.g. `#0B2545` primary, `#13315C` secondary) with a light accent (e.g. sea blue / teal) for buttons and highlights.
- **Day / night mode:** toggle (sun/moon icon) always visible in the top header. Remembers the user's choice; defaults to the phone's system setting.
  - Day: white/light grey background, navy text and headers.
  - Night: deep navy/near-black background, light text.
- **Mobile-first:** most users will be on phones; big buttons, simple forms.
- **Style:** clean, modern, simple. Status shown with coloured badges (e.g. yellow Waiting, blue Payment due, green Confirmed, red Cancelled).
- **Logo:** "Eku Dhathuru" wordmark with a boat/wave icon (to be supplied or designed).

## 11. Technical approach (suggested)

Same stack as Hamid's other projects:

| Part | Tool |
|---|---|
| Frontend | Next.js + Tailwind CSS |
| Database, login, file storage | Supabase (Postgres, Phone OTP auth, Storage for slips) |
| SMS for OTP | Supabase phone auth with **Twilio** (Twilio Verify or Messaging Service) |
| Hosting | Vercel |
| Code | GitHub (private repo) |

### Main data tables
- `profiles` — id, phone, full_name, address, contact_number, role (traveler/admin), created_at
- `islands` — id, name, atoll, type, active, sort_order
- `trip_requests` — id, user_id, destination_island_id, destination_other, travel_date, preferred_time, seats, infants, trip_type, return_date, return_time, note, status, trip_id, created_at
- `trips` — id, destination, vessel_name, vessel_contact, capacity, departure_at, meeting_point, return_at, vessel_cost, service_fee, price_per_seat, payment_deadline, status, cancel_reason
- `payments` — id, request_id, amount, slip_url, status (pending/approved/rejected), reject_reason, reviewed_at
- `refunds` — id, request_id, amount, status (due/refunded), refunded_at
- `settings` — bml_account_name (Hamid Rasheed), bml_account_number (7703243837101), contact_number (7437779), refund_cutoff_hours (24), payment_deadline_hours (2), default_service_fee, rounding

### Security
- Travelers see only their own requests and slips.
- Payment slips stored in a private storage bucket; only the owner and admin can view.
- Only admin can create trips, approve payments and change settings (Supabase Row Level Security).
- Demand counts on the public site show numbers only, never names or phone numbers.

## 12. Success measures

- Number of trip requests per week
- % of requests that become arranged trips
- Average seats filled per trip
- Time from slip upload to confirmation (target: under 2 hours during the day)
- Fewer "who's travelling?" posts on social media

## 13. Release plan

| Phase | Scope |
|---|---|
| **1 — MVP** | Phone login, request form, My Trips, admin demand board, arrange trip with auto-price, slip upload & approval, day/night mode |
| **2** | Cancellations & refunds, passenger list download, trip cancellation, FAQ page |
| **3 (later)** | SMS/Viber notifications, Dhivehi language, multiple starting islands, vessel-owner accounts, online payment |

## 14. Open questions

1. **Service fee** — fixed amount per trip, per seat, or none?
2. **Domain name** — e.g. ekudhathuru.com / ekudhathuru.mv?
3. Should the list of **open trips with free seats** be public, so people can join without a prior request?

### Resolved (30 Nov 2026)
- No ID card number; collect full name, address and contact number.
- Twilio for SMS login codes.
- Infants under 1 year free; all others pay the adult fare.
- Payment and slip upload required at least 2 hours before departure.
- Contact number 7437779; BML account Hamid Rasheed — 7703243837101.
- Destination list: all islands (inhabited and uninhabited) of Haa Alifu, Haa Dhaalu and Shaviyani atolls, from atollsofmaldives.gov.mv.

## 15. Destination island list

**Source:** Atolls of Maldives (Government of Maldives) — https://www.atollsofmaldives.gov.mv/atolls (accessed 30 Nov 2026). Island names are spelled as on that site. It includes **all islands** (inhabited, uninhabited, resort, industrial and protected) in the three atolls: **130 islands** in total (43 Haa Alifu, 34 Haa Dhaalu, 53 Shaviyani), so **129 destinations** once Nellaidhoo is excluded.

**How it works on the site**
- The destination dropdown is grouped by atoll and searchable. Kulhudhuffushi is shown first as the most common destination.
- Inside each atoll, **inhabited islands are listed first**, then the rest (resorts, uninhabited, industrial, protected), each with a small type label.
- **Nellaidhoo is excluded** because it is the starting point.
- "Other" stays available for anywhere not listed.
- The admin can add, rename, hide or reorder islands in Settings.
- The `islands` table stores: id, name, atoll (HA / HDh / Sh), type, active, sort_order.

### Haa Alifu — Thiladhunmathi Uthuruburi (HA) — 43 islands

| # | Island | Type |
|---|---|---|
| 1 | Alidhoo | Resort |
| 2 | Alidhuffarufinolhu | Resort |
| 3 | Baarah | Inhabited |
| 4 | Beenaafushi (Bibeerah) | Uninhabited |
| 5 | Berinmadhoo | Proposed resort |
| 6 | Dhapparuhuraa | Uninhabited |
| 7 | Dhigufaruhuraa | Uninhabited (sand bank) |
| 8 | Dhihdhoo | Inhabited |
| 9 | Dhonakulhi | Resort |
| 10 | Filladhoo | Inhabited |
| 11 | Gaafushi | Uninhabited |
| 12 | Gaamathikulhudhoo | Resort |
| 13 | Gallandhoo | Protected |
| 14 | Govvaafushi | Uninhabited |
| 15 | Hathifushi | Uninhabited |
| 16 | Huvahandhoo | Uninhabited |
| 17 | Huvarafushi | Inhabited |
| 18 | Ihavandhoo | Inhabited |
| 19 | Innafinolhu | Protected |
| 20 | Kan'daalifinolhu | Uninhabited |
| 21 | Kelaa | Inhabited |
| 22 | Kudafinolhu | Uninhabited |
| 23 | Maafahi | Uninhabited, industrial |
| 24 | Maafinolhu | Resort |
| 25 | Maarandhoo | Inhabited |
| 26 | Maarandhoofarufinolhu | Uninhabited |
| 27 | Madulu | Uninhabited |
| 28 | Manafaru | Resort |
| 29 | Matheerah | Uninhabited |
| 30 | Medhafushi (Medhufinolhu) | Resort |
| 31 | Mulhadhoo | Inhabited |
| 32 | Mulidhoo | Uninhabited |
| 33 | Muraidhoo | Inhabited |
| 34 | Naridhoo | Resort |
| 35 | Thakandhoo | Inhabited |
| 36 | Thuraakunu | Inhabited |
| 37 | Uligamu | Inhabited, historical |
| 38 | Umuraiyfinolhu | Uninhabited (sand bank) |
| 39 | Un'gulifinolhu | Uninhabited |
| 40 | Utheemu | Inhabited |
| 41 | Van'gaaru | Uninhabited |
| 42 | Vashafaru | Inhabited |
| 43 | Velifinolhu | Uninhabited |

### Haa Dhaalu — Thiladhunmathi Dhekunuburi (Nellaidhoo shown here for completeness, but not a destination) (HDh) — 34 islands

| # | Island | Type |
|---|---|---|
| 1 | Dhipparufushi | Uninhabited |
| 2 | Faridhoo | Uninhabited |
| 3 | Fenboahuraa | Uninhabited |
| 4 | Finey | Inhabited |
| 5 | Hanimaadhoo | Inhabited |
| 6 | Hirimaradhoo | Inhabited |
| 7 | Hirinaidhoo | Uninhabited |
| 8 | Hon'daafushi | Proposed resort |
| 9 | Hon'daidhoo | Uninhabited, industrial |
| 10 | Innafushi | Protected |
| 11 | Kanamana | Uninhabited |
| 12 | Kattalafushi | Uninhabited |
| 13 | Keylakunu | Protected |
| 14 | Kudafarufasgandu | Resort |
| 15 | Kudamuraidhoo | Uninhabited |
| 16 | Kulhudhuffushi | Inhabited |
| 17 | Kumundhoo | Inhabited |
| 18 | Kun'burudhoo | Inhabited |
| 19 | Kuredhigadu (Huskuredhi) | Not stated |
| 20 | Kurin'bee | Inhabited |
| 21 | Maavaidhoo | Uninhabited |
| 22 | Makunudhoo | Inhabited |
| 23 | Muiri | Resort |
| 24 | Naagoashi | Proposed resort |
| 25 | Naivaadhoo | Inhabited |
| 26 | Nellaidhoo | Inhabited — starting point |
| 27 | Neykurendhoo | Inhabited |
| 28 | Nolhivaramu | Inhabited |
| 29 | Nolhivaranfaru | Inhabited |
| 30 | Ruffushi | Uninhabited |
| 31 | Theefaridhoo | Uninhabited, industrial |
| 32 | Vaikaradhoo | Inhabited |
| 33 | Vaikaramuraidhoo | Uninhabited, industrial |
| 34 | Veligan'du (Veligau) | Uninhabited |

### Shaviyani — Miladhunmadulu Uthuruburi (Sh) — 53 islands

| # | Island | Type |
|---|---|---|
| 1 | Bileiyfahi | Inhabited |
| 2 | Bis alhaahuraa | Uninhabited |
| 3 | Boduhuraa | Uninhabited |
| 4 | Bolissafaru | Protected |
| 5 | Dhigurah | Uninhabited |
| 6 | Dholhiyadhoo | Resort |
| 7 | Dholhiyadhookudarah | Uninhabited |
| 8 | Dhonvelihuraa (Thahbeyhuraa) | Uninhabited |
| 9 | Ekasdhoo | Uninhabited, industrial |
| 10 | Eriadhoo | Uninhabited, industrial |
| 11 | Farukolhu | Protected |
| 12 | Feevah | Inhabited |
| 13 | Feydhoo | Inhabited |
| 14 | Firubaidhoo | Uninhabited |
| 15 | Foakaidhoo | Inhabited |
| 16 | Funadhoo | Inhabited |
| 17 | Fushifaru | Resort |
| 18 | Gaakoshibi | Resort |
| 19 | Gallaidhoo | Uninhabited |
| 20 | Goidhoo | Inhabited |
| 21 | Gonaafarufinolhu | Uninhabited |
| 22 | Horubadhoo (Hirubadhoo) | Uninhabited |
| 23 | Hurasfaru | Uninhabited |
| 24 | Kakaa eriyadhoo | Uninhabited |
| 25 | Kan'baalifaru | Proposed resort |
| 26 | Kan'ditheemu | Inhabited |
| 27 | Keekimini | Uninhabited, industrial |
| 28 | Komandoo | Inhabited |
| 29 | Kudadhoo | Uninhabited |
| 30 | Kudafarufinolhu | Uninhabited |
| 31 | Kudalhaimendhoo | Resort |
| 32 | Lhaimagu | Inhabited |
| 33 | Maakan'doodhoo | Uninhabited |
| 34 | Maaun'goodhoo | Inhabited |
| 35 | Madidhoo | Uninhabited, industrial |
| 36 | Madikurehdhoo | Uninhabited |
| 37 | Mairah (Dhiguvelidhoo) | Uninhabited |
| 38 | Maroshi | Inhabited |
| 39 | Mathi Komandoo | Uninhabited |
| 40 | Medhukun'burudhoo | Uninhabited, industrial |
| 41 | Medhurah | Uninhabited |
| 42 | Migoodhoo | Uninhabited |
| 43 | Milandhoo | Inhabited |
| 44 | Naainfaru | Uninhabited |
| 45 | Naainfarufinolhu | Resort |
| 46 | Naalaahuraa | Protected |
| 47 | Nalandhoo | Uninhabited, industrial |
| 48 | Narudhoo | Inhabited |
| 49 | Narurin'budhoo | Uninhabited |
| 50 | Neyo | Uninhabited, industrial |
| 51 | Noomaraa | Inhabited |
| 52 | Raggan'duhuraa | Uninhabited |
| 53 | Vagaru | Proposed resort |

> Note: the source site marks some islands that many people know as inhabited (e.g. Faridhoo, Maavaidhoo, Hathifushi, Firubaidhoo) as uninhabited, as their populations were moved. Types are copied from the source as-is.
