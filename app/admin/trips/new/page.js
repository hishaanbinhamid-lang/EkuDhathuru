import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import TripForm from './TripForm';

export default async function NewTripPage({ searchParams }) {
  const supabase = createClient();
  await supabase.rpc('expire_overdue');

  const [{ data: requests }, { data: settings }, { data: islands }, { data: vessels }] = await Promise.all([
    supabase
      .from('trip_requests')
      .select('*, islands(name), profiles(full_name, contact_number)')
      .eq('status', 'waiting')
      .order('travel_date')
      .order('created_at'),
    supabase.from('settings').select('*').single(),
    supabase.from('islands').select('id, name, atoll, type, sort_order').eq('active', true).order('sort_order').order('name'),
    supabase.from('vessels').select('*').eq('active', true).order('vessel_name'),
  ]);

  const initial = {
    origin: typeof searchParams?.origin === 'string' ? searchParams.origin : '',
    dest: typeof searchParams?.dest === 'string' ? searchParams.dest : '',
    date: typeof searchParams?.date === 'string' ? searchParams.date : '',
    island: typeof searchParams?.island === 'string' ? searchParams.island : '',
  };

  return (
    <div>
      <PageTitle title="Arrange a trip" subtitle="Pick the route and waiting requests, choose a vessel and enter the cost. The price per seat is calculated for you." />
      <TripForm requests={requests || []} settings={settings} islands={islands || []} initial={initial} vessels={vessels || []} />
    </div>
  );
}
