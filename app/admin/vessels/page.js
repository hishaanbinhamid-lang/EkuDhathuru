import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import VesselManager from './VesselManager';

export const metadata = { title: 'Vessels — Eku Dhathuru Admin' };

export default async function VesselsPage() {
  const supabase = createClient();
  const [{ data: vessels }, { data: trips }] = await Promise.all([
    supabase.from('vessels').select('*').order('active', { ascending: false }).order('vessel_name'),
    supabase.from('trips').select('vessel_id, status'),
  ]);

  const tripCounts = {};
  (trips || []).forEach((t) => {
    if (t.vessel_id) tripCounts[t.vessel_id] = (tripCounts[t.vessel_id] || 0) + 1;
  });

  return (
    <div>
      <PageTitle
        title="Vessels & captains"
        subtitle="Saved vessels appear when you arrange a trip. Only admins can see captain and account details."
      />
      <VesselManager vessels={vessels || []} tripCounts={tripCounts} />
    </div>
  );
}
