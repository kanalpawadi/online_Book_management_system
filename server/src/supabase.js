import { createClient } from '@supabase/supabase-js';
import { config } from './config.js';

if (!config.supabaseUrl || !config.serviceRoleKey) {
  console.error('\n✖ Missing SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in server/.env (see .env.example)\n');
  process.exit(1);
}

// Service-role client: full access, used only on the server.
export const supabase = createClient(config.supabaseUrl, config.serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});
