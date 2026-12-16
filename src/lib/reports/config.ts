const url = import.meta.env.VITE_SUPABASE_URL as string | undefined
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined

// Undefined until .env is filled in. The key is the public one (publishable, or the older anon key).
export const config = url && key ? { url: url.replace(/\/$/, ''), key } : undefined
