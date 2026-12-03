/* eslint-disable @next/next/no-img-element */

// Sponsor slot on the home page. To change the ad, replace
// public/eku-dhathuru-full-banner-ad.png (keep the same file name).
export default function SponsorBanner() {
  return (
    <section className="container-page mt-12" aria-label="Sponsored">
      <p className="mb-2 text-right text-[11px] font-semibold uppercase tracking-widest text-slate-500 dark:text-slate-400">
        Sponsored
      </p>
      <a href="tel:+9607437779" className="block overflow-hidden rounded-xl transition hover:opacity-95">
        <img
          src="/eku-dhathuru-full-banner-ad.png"
          alt="Advertise your business on Eku Dhathuru – call 7437779"
          style={{ width: '100%', height: 'auto', borderRadius: 12, display: 'block' }}
        />
      </a>
    </section>
  );
}
