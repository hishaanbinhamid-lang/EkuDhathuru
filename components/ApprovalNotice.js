import Link from 'next/link';

export default function ApprovalNotice({ status, contact }) {
  if (status === 'approved') return null;
  const rejected = status === 'rejected';
  return (
    <div className={rejected ? 'alert-error' : 'alert-info'}>
      <p className="font-semibold">{rejected ? 'Your account was not approved' : 'Your account is waiting for approval'}</p>
      <p className="mt-1">
        {rejected
          ? 'Please contact us if you think this is a mistake.'
          : "We'll check your details soon. Once approved, you can request seats. Please check back later."}
        {contact && (
          <>
            {' '}Questions? Call <a href={'tel:' + contact} className="font-semibold underline">{contact}</a> or see{' '}
            <Link href="/contact" className="font-semibold underline">Contact</Link>.
          </>
        )}
      </p>
    </div>
  );
}
