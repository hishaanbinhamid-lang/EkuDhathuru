import Link from 'next/link';
import { createClient } from '@/lib/supabase/server';

export const metadata = { title: 'How it works — Eku Dhathuru' };

export default async function HowItWorksPage() {
  const { data: s } = await createClient().from('settings').select('*').single();
  const deadline = s?.payment_deadline_hours ?? 2;

  const faqs = [
    {
      q: 'Where do trips start from?',
      a: 'You can be picked up from Nellaidhoo, Naivaadhoo, Kurinbi or Kulhudhuffushi, and go to any island in Haa Alifu, Haa Dhaalu or Shaviyani (choose "Other" if your island is not listed).',
    },
    {
      q: 'How is the price decided?',
      a: 'We hire a local vessel and the cost is shared equally between everyone on the trip. The price per seat is shown when the trip is arranged, and it will not go up after that.',
    },
    {
      q: 'Can I book a fishing trip?',
      a: 'Yes. On Request a seat, choose "Fishing trip", pick your pick-up point and day, and tell us how many people are in your group. We arrange a boat when a group forms. Fishing gear is provided, the boat cost is split equally, and the catch is shared equally by the group. Children under 2 cannot join. If the weather cancels the trip, you get a full refund.',
    },
    { q: 'Do children pay?', a: 'Infants under 1 year travel free. Everyone aged 1 year and over pays the normal seat price.' },
    {
      q: 'How do I pay?',
      a: `Transfer the amount by BML to the account shown on your trip page, then upload a photo or PDF of the slip. Please pay at least ${deadline} hours before departure, or the seat will be released.`,
    },
    { q: 'When is my seat confirmed?', a: 'As soon as we check your slip. You will see "Seat confirmed" on your My Trips page.' },
    {
      q: 'Can I cancel?',
      a: 'Only before the trip is arranged. While your request is waiting, you can cancel it anytime from My Trips. Once the trip is arranged, seats cannot be cancelled, because the vessel is booked and the cost is shared by everyone on board.',
    },
    { q: 'What if the trip is cancelled?', a: 'If we cancel a trip (for example due to bad weather), everyone who paid gets a full refund.' },
    { q: 'What if not enough people request?', a: 'We will decide whether the trip can still go ahead. If not, your request will show as expired and you pay nothing.' },
    { q: 'Why do I need to wait for approval?', a: 'We check new accounts so only real travelers can book seats. Approval is usually quick.' },
    { q: 'I forgot my password', a: 'Contact us and we will set a new password for you.' },
    { q: 'Will I get an SMS?', a: 'No. Updates are shown on the site. Please check your My Trips page for the latest status.' },
  ];

  return (
    <div className="container-page py-10">
      <div className="mx-auto max-w-3xl">
        <h1 className="text-3xl">How it works</h1>
        <ol className="mt-6 space-y-3">
          {[
            'Create an account with your phone number and a password. We approve new accounts.',
            'Once approved, log in and request a seat.',
            'When enough people want to go on the same day, we book a local vessel.',
            'You see the trip details and the amount to pay on your My Trips page.',
            'Pay by BML transfer and upload the slip.',
            'We check the slip and confirm your seat. Travel together!',
          ].map((step, i) => (
            <li key={i} className="card flex items-center gap-4 !p-4">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-navy-800 font-bold text-white dark:bg-sea-500 dark:text-navy-950">
                {i + 1}
              </span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-2xl">Questions</h2>
        <div className="mt-4 space-y-3">
          {faqs.map((f) => (
            <details key={f.q} className="card group !p-0">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 p-5 font-semibold">
                {f.q}
                <span className="text-xl transition group-open:rotate-45">+</span>
              </summary>
              <p className="muted px-5 pb-5 text-sm">{f.a}</p>
            </details>
          ))}
        </div>

        <div className="mt-10 text-center">
          <Link href="/request" className="btn-primary px-8 py-3 text-base">Request a seat</Link>
        </div>
      </div>
    </div>
  );
}
