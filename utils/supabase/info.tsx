/* Supabase configuration
 * Default value tetap memakai database Supabase lama.
 * Di Vercel, boleh isi environment variable VITE_SUPABASE_PROJECT_ID dan
 * VITE_SUPABASE_ANON_KEY dengan nilai yang sama agar konfigurasi lebih aman.
 */

const defaultProjectId = "rxjpllxzayakrplwekff";
const defaultPublicAnonKey = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ4anBsbHh6YXlha3JwbHdla2ZmIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyNTQxNzYsImV4cCI6MjA4ODgzMDE3Nn0.xgJkaAtH-sAHTN0bUbYChQN5M3xuTHgyWpFHbV2TfL4";

export const projectId = import.meta.env.VITE_SUPABASE_PROJECT_ID || defaultProjectId;
export const publicAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || defaultPublicAnonKey;
