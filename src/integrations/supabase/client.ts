import { createClient } from "@supabase/supabase-js";

import { demoFetch, demoStorage } from "@/demo/supabase";
import type { Database } from "./types";

/** VITE_DEMO=1 : données fictives en mémoire, sans compte ni projet Supabase. */
export const isDemo = import.meta.env.VITE_DEMO === "1";

const SUPABASE_URL = isDemo ? "https://demo.invalid" : import.meta.env.VITE_SUPABASE_URL;
const SUPABASE_PUBLISHABLE_KEY = isDemo ? "demo" : import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY;

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_PUBLISHABLE_KEY);

if (!isSupabaseConfigured) {
  console.error("Supabase n'est pas configuré : voir .env.example.");
}

export const supabase = isSupabaseConfigured
  ? createClient<Database>(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: {
        storage: isDemo ? demoStorage : localStorage,
        persistSession: true,
        autoRefreshToken: !isDemo,
      },
      global: isDemo ? { fetch: demoFetch } : undefined,
    })
  : null;
