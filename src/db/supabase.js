import {createClient} from "@supabase/supabase-js";

const envUrl = import.meta.env.VITE_SUPABASE_URL;
const envKey = import.meta.env.VITE_SUPABASE_KEY;

if (!envUrl || !envKey) {
  console.warn(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_KEY — check your .env and restart vite"
  );
} else if (envKey.startsWith("sb_publishable_") && envKey.length < 40) {
  // Real sb_publishable_ keys are ~46 chars; legacy anon JWTs start with eyJ
  // and are much longer. Only warn on an obviously truncated publishable key.
  console.warn(
    "VITE_SUPABASE_KEY looks truncated. Paste the full key from Supabase Dashboard → Project Settings → API Keys, then restart vite."
  );
}

export const supabaseUrl = envUrl || "https://placeholder.supabase.co";

// createClient() throws on undefined url/key, which would hide the warning
// above (and the unreachable banner). Fall back to harmless placeholders so
// the app boots and every data call fails soft through the fallback layer.
const supabase = createClient(supabaseUrl, envKey || "placeholder-anon-key");

export default supabase;
