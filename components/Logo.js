/* eslint-disable @next/next/no-img-element */
export default function Logo({ className = '' }) {
  return (
    <span className={'inline-flex items-center ' + className}>
      <img src="/logo.svg" alt="Eku Dhathuru" width={149} height={40} className="h-10 w-auto dark:hidden" />
      <img src="/logo-white.svg" alt="Eku Dhathuru" width={149} height={40} className="hidden h-10 w-auto dark:block" />
    </span>
  );
}
