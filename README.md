# Eku Dhathuru — Travel together

Shared vessel seat booking from Hdh. Nellaidhoo to nearby islands.
Built with **Next.js 14**, **Supabase** (database, phone login, file storage) and **Tailwind CSS**. Hosted on **Vercel**.

See `PRD.md` for the full product plan.

---

## What's inside

| Part | Pages |
|---|---|
| Public | Home (arranged trips, who wants to travel, how it works), How it works / FAQ, Contact |
| Traveler | Log in with phone + SMS code, Profile (name, address, contact), Request a seat, My Trips, Trip details (pay, upload slip, cancel) |
| Admin (`/admin`) | Dashboard, Demand board, Arrange trip (auto price), Trip details (passenger list, print, CSV, add/remove, cancel, complete), Payments (check slips), Refunds, Travelers, Settings (BML details, rules, island list) |

Day/night mode switch is at the top of every page. Main colour is navy blue.

---

## Setup — step by step

You only need to do this once.

### 1. Create the Supabase project

1. Create a new Supabase project named `eku-dhathuru`, region **Singapore** or **Mumbai** (closest to the Maldives).
   Your other Supabase projects were created through Vercel, so you can do the same: **Vercel → Storage → Create Database → Supabase**.
   Note: the Supabase free plan allows **2 active projects**. If you already have two, pause one or upgrade before creating this one.
2. When it's ready, open **SQL Editor → New query**.
3. Open the file `supabase/schema.sql` from this folder, copy everything, paste it in and press **Run**.
   It creates all tables, security rules, the private `slips` storage bucket and all 129 islands.
   (It's safe to run again later.)

### 2. Turn on phone login with Twilio

1. Create an account at <https://www.twilio.com> and buy/enable a number or a **Messaging Service** that can send SMS to the Maldives (+960).
   In Twilio go to **Messaging → Settings → Geo permissions** and make sure **Maldives** is ticked.
2. From the Twilio console copy: **Account SID**, **Auth Token**, and the **Messaging Service SID** (starts with `MG`).
3. In Supabase go to **Authentication → Sign In / Providers → Phone**:
   - Turn **Enable Phone provider** ON
   - SMS provider: **Twilio**
   - Paste Account SID, Auth Token and Message Service SID
   - Save
4. (Recommended) **Authentication → Rate limits**: keep the SMS limit low (e.g. 30 per hour) to avoid surprise Twilio bills.

### 3. Put the Supabase keys in the project

1. In Supabase go to **Project Settings → API**. Copy the **Project URL** and the **anon public** key.
2. In this folder, copy `env-example.txt` to a new file named `.env.local` and paste the two values.

### 4. Run it on your computer (optional)

You need Node.js 18 or newer (<https://nodejs.org>). In this folder:

```bash
npm install
npm run dev
```

Open <http://localhost:3000>.

### 5. Make yourself the admin

1. Open the site and log in with your phone number (7437779). Fill in your profile.
2. In Supabase **SQL Editor** run:

```sql
update public.profiles set role = 'admin' where phone = '9607437779';
```

3. Refresh the site — an **Admin** link appears in the menu.

### 6. Put it online with Vercel

1. Push this folder to a new private GitHub repo (e.g. `eku-dhathuru`). The `.env.local` file is **not** uploaded (it's in `.gitignore`).
2. On <https://vercel.com> → **Add New → Project** → import the repo.
3. Under **Environment Variables** add:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
4. Press **Deploy**.
5. Back in Supabase → **Authentication → URL Configuration**, set **Site URL** to your Vercel address (and later your own domain).

### 7. (Optional) Auto-expire unpaid seats

Unpaid seats are released automatically whenever someone opens the site. To do it on a timer as well, enable **pg_cron** in Supabase (**Database → Extensions**) and run:

```sql
select cron.schedule('expire-overdue', '*/10 * * * *', 'select public.expire_overdue()');
```

---

## How the main flow works

1. Traveler logs in with phone + SMS code, fills in name, address and contact number.
2. Traveler requests a seat (destination, date, time, seats, infants under 1 free, one-way or return) → status **Waiting**.
3. Admin opens **Demand**, presses **Arrange trip**, ticks the requests, enters vessel details and the hire cost.
   Price per seat = (vessel cost + service fee) ÷ seats, rounded **up** to the nearest MVR 5. It is fixed once published.
4. Travelers see **Payment due** with the BML account (Hamid Rasheed · 7703243837101) and pay at least **2 hours before departure**.
5. Traveler uploads the slip → admin **Approves** in **Payments** → **Seat confirmed**.
6. Traveler cancels ≥ 24 hours before departure → refund listed in **Refunds**. Admin cancels a trip → everyone who paid is listed for a refund.
7. After the trip, admin presses **Mark completed**.

All rules (payment deadline, refund cut-off, service fee, rounding, BML details, contact number) can be changed in **Admin → Settings**.

---

## Folder map

```
app/                 pages (each folder = a URL)
  admin/             admin panel
  my-trips/          traveler's trips + trip details
  request/           seat request form
  login/ profile/    phone login and profile
components/          header, day/night toggle, island picker, badges
lib/                 Supabase connection + helpers (dates, prices, statuses)
supabase/schema.sql  the whole database — run once in Supabase
middleware.js        keeps people logged in, protects private pages
```
