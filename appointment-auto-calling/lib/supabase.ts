import 'server-only';
import { createClient } from '@supabase/supabase-js';
import { getSupabaseConfig } from './supabase-config';

const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY || '';
const { url: supabaseUrl, key: supabaseAnonKey } = getSupabaseConfig();

export const hasSupabaseServiceKey = Boolean(supabaseServiceKey);
export const supabaseAdmin = supabaseServiceKey
  ? createClient(supabaseUrl, supabaseServiceKey)
  : createClient(supabaseUrl, supabaseAnonKey);
