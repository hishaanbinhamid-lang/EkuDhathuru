export const NO_CANCEL_TEXT = 'Seats cannot be cancelled once the trip is arranged.';

export default function NoCancelNotice({ arranged = false, className = '' }) {
  return (
    <div className={'alert-warning ' + className} role="note">
      <strong>⚠️ Please note:</strong>{' '}
      {arranged
        ? 'Your trip is arranged, so this seat can no longer be cancelled. Please pay and upload the slip before the deadline.'
        : 'Seats cannot be cancelled once the trip is arranged. Only request a seat if you are sure you will travel.'}
    </div>
  );
}
