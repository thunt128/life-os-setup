import { createBrowserClient } from "@supabase/ssr";

// One shared Supabase client for the browser.
// Reads your project URL + anon key from .env.local.
// The anon key is safe to expose to the browser — Row Level Security
// is what actually protects your data.
// Fall back to harmless placeholders ONLY when the env vars are missing.
// When real values are present (local dev + Vercel) behavior is identical.
// This keeps the production build / preview deploys from crashing during
// static prerender when secrets aren't configured yet.
export const supabase = createBrowserClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL || "https://placeholder.supabase.co",
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key"
);
