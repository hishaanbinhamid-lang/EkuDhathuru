'use client';

export default function Error({ error, reset }) {
  return (
    <div className="container-page py-20 text-center">
      <h1 className="text-3xl">Something went wrong</h1>
      <p className="muted mt-2">{error?.message || 'Please try again.'}</p>
      <button onClick={() => reset()} className="btn-primary mt-6">Try again</button>
    </div>
  );
}
