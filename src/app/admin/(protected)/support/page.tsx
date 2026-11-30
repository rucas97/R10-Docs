import { SupportListClient } from './SupportListClient';
import { createClient } from '@supabase/supabase-js';

export default async function AdminSupportPage() {
  const admin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!);
  const { data: convs } = await admin.from('support_conversations')
    .select('*').order('last_message_at', { ascending: false }).limit(100);
  return <SupportListClient initial={convs ?? []} />;
}
