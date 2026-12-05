export function isSupabaseConfigured(): boolean {
  if (process.env.NEXT_PUBLIC_ENABLE_REMOTE_SUPABASE === 'false') {
    return false;
  }
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !anonKey || url.includes('your-project-id')) {
    return false;
  }
  return true;
}
