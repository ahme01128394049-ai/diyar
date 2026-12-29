import { createClient } from '@supabase/supabase-js'

export const supabaseUrl = 'https://doygfwdtuganpzlaoczf.supabase.co'

export const supabaseKey = 'sb_publishable_EwOUki3-mYYoixN-kWfKLw_EY8o1Aa-'

export const supabase = createClient(supabaseUrl, supabaseKey)