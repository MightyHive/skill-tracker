const { createClient } = require('@supabase/supabase-js');
const fs = require('fs');
const path = require('path');
const https = require('https');

// Ignore SSL certificate errors (same as the app)
const agent = new https.Agent({
    rejectUnauthorized: false
});

// Load environment variables from .env.local manually
const envPath = path.resolve(process.cwd(), '.env.local');
let supabaseUrl = '';
let serviceRoleKey = '';

try {
    const envContent = fs.readFileSync(envPath, 'utf8');
    const envLines = envContent.split('\n');

    for (const line of envLines) {
        const [key, value] = line.split('=');
        if (key === 'NEXT_PUBLIC_SUPABASE_URL') {
            supabaseUrl = value;
        } else if (key === 'SUPABASE_SERVICE_ROLE_KEY') {
            serviceRoleKey = value;
        }
    }
} catch (error) {
    console.error('❌ Error reading .env.local file:', error.message);
    process.exit(1);
}

if (!supabaseUrl || !serviceRoleKey) {
    console.error('❌ Missing Supabase environment variables in .env.local');
    console.error('NEXT_PUBLIC_SUPABASE_URL:', supabaseUrl ? '✓' : '✗');
    console.error('SUPABASE_SERVICE_ROLE_KEY:', serviceRoleKey ? '✓' : '✗');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, serviceRoleKey, {
    global: { fetch: (url, options = {}) => fetch(url, { ...options, agent }) }
});

const TARGET_EMAIL = 'yoann.leny@monks.com';

async function setAdmin() {
    console.log(`🔍 Looking for user: ${TARGET_EMAIL}`);

    try {
        // First check if profile exists
        const { data: existingProfile, error: fetchError } = await supabase
            .from('user_profiles')
            .select('*')
            .eq('email', TARGET_EMAIL)
            .single();

        if (fetchError && fetchError.code !== 'PGRST116') { // PGRST116 = not found
            console.error('❌ Error checking profile:', fetchError);
            return;
        }

        if (existingProfile) {
            // Profile exists, update role to admin
            const { data, error } = await supabase
                .from('user_profiles')
                .update({ role: 'admin' })
                .eq('email', TARGET_EMAIL)
                .select();

            if (error) {
                console.error('❌ Error updating profile:', error);
                return;
            }

            console.log(`✅ Successfully promoted ${TARGET_EMAIL} to admin!`);
            console.log('Updated profile:', data[0]);
        } else {
            // Profile doesn't exist, we need to create it first
            console.log(`⚠️ User profile not found for ${TARGET_EMAIL}.`);
            console.log('This user needs to sign in at least once to create a profile first.');

            // Try to get user from auth
            const { data: authUser, error: authError } = await supabase.auth.admin.listUsers();
            const user = authUser?.users?.find(u => u.email === TARGET_EMAIL);

            if (user) {
                console.log('Found user in auth, creating profile...');

                const { data: newProfile, error: createError } = await supabase
                    .from('user_profiles')
                    .insert({
                        id: user.id,
                        email: user.email,
                        name: user.user_metadata?.name || user.email?.split('@')[0] || 'User',
                        image: user.user_metadata?.avatar_url || user.user_metadata?.picture,
                        role: 'admin'
                    })
                    .select();

                if (createError) {
                    console.error('❌ Error creating profile:', createError);
                    return;
                }

                console.log(`✅ Successfully created admin profile for ${TARGET_EMAIL}!`);
                console.log('New profile:', newProfile[0]);
            } else {
                console.log(`User ${TARGET_EMAIL} not found in auth. Please sign in first.`);
            }
        }
    } catch (error) {
        console.error('Unexpected error:', error);
    }
}

setAdmin();