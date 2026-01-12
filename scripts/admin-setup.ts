
import { createClient } from '@supabase/supabase-js';
import dotenv from 'dotenv';
import path from 'path';

// Load environment variables from .env.local
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Missing Supabase environment variables');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey);

const TARGET_EMAIL = 'yoann.leny@monks.com';

async function setAdmin() {
    console.log(`🔍 Looking for user: ${TARGET_EMAIL}`);

    // 1. Get user ID from Auth (optional, but good for verification if needed, 
    // currently we rely on the profile table having the same email)

    // 2. Update user_profiles table
    const { data, error } = await supabase
        .from('user_profiles')
        .update({ role: 'admin' })
        .eq('email', TARGET_EMAIL)
        .select();

    if (error) {
        console.error('❌ Error updating profile:', error);
        return;
    }

    if (data && data.length > 0) {
        console.log(`✅ Successfully promoted ${TARGET_EMAIL} to admin!`);
        console.log('Updated profile:', data[0]);
    } else {
        console.log(`⚠️ User profile not found for ${TARGET_EMAIL}.`);
        console.log('Make sure the user has signed in at least once to create a profile.');
    }
}

setAdmin();
