import { createClient } from '@/lib/supabase/server';
import PageTitle from '@/components/PageTitle';
import SettingsForm from './SettingsForm';
import IslandManager from './IslandManager';

export default async function SettingsPage() {
  const supabase = createClient();
  const [{ data: settings }, { data: islands }] = await Promise.all([
    supabase.from('settings').select('*').single(),
    supabase.from('islands').select('*').order('atoll').order('sort_order').order('name'),
  ]);

  return (
    <div className="space-y-8">
      <PageTitle title="Settings" subtitle="Payment details, rules and the island list." />
      <SettingsForm settings={settings} />
      <IslandManager islands={islands || []} />
    </div>
  );
}
