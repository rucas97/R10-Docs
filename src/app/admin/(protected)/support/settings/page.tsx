import { SupportSettingsClient } from './SupportSettingsClient';
import { createClient } from '@supabase/supabase-js';

export default async function SupportSettingsPage() {
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { data } = await admin.from('support_settings').select('*').eq('id', 1).maybeSingle();
  return <SupportSettingsClient initial={data ?? {}} />;
}
