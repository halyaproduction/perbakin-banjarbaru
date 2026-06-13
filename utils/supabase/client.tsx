import { createClient } from '@supabase/supabase-js';
import { projectId, publicAnonKey } from './info';

// Singleton instance of Supabase client
let supabaseInstance: ReturnType<typeof createClient> | null = null;

/**
 * Get Supabase client singleton instance
 * This ensures we only create one Supabase client across the entire app
 */
export function getSupabaseClient() {
  if (!supabaseInstance) {
    const supabaseUrl = `https://${projectId}.supabase.co`;
    supabaseInstance = createClient(supabaseUrl, publicAnonKey, {
      realtime: {
        params: {
          eventsPerSecond: 10,
        },
      },
    });
  }
  return supabaseInstance;
}
