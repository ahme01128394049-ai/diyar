import { createClient } from '@supabase/supabase-js'

const supabaseUrl = 'https://doygfwdtuganpzlaoczf.supabase.co'
const supabaseKey = 'sb_publishable_EwOUki3-mYYoixN-kWfKLw_EY8o1Aa-'

export const supabase = createClient(supabaseUrl, supabaseKey)