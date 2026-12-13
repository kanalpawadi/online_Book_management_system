import 'dotenv/config';

export const config = {
  port: Number(process.env.PORT) || 5000,
  supabaseUrl: process.env.SUPABASE_URL,
  serviceRoleKey: process.env.SUPABASE_SERVICE_ROLE_KEY,
  clientUrls: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim()),
  loanDays: Number(process.env.LOAN_DAYS) || 14,
  finePerDay: Number(process.env.FINE_PER_DAY) || 10,
  maxActiveLoans: Number(process.env.MAX_ACTIVE_LOANS) || 3,
};
