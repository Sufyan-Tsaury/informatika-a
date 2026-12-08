import { createClient } from '@supabase/supabase-js';

const supabaseUrl =
  process.env.NEXT_PUBLIC_SUPABASE_URL || 'https://mndlahushhtjnrmwlckn.supabase.co';
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1uZGxhaHVzaGh0am5ybXdsY2tuIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY0MzY3NjgsImV4cCI6MjExMjAxMjc2OH0.oxHU6e9t0ZL1IGH8cZg8t8CIjhyBKJsouytOsO-3zmY';

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
  },
});

export const isSupabaseConfigured = () => {
  return Boolean(supabaseUrl && supabaseAnonKey && !supabaseUrl.includes('placeholder'));
};
