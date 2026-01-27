import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables
config({ path: '.env.local' });

// Workaround for self-signed certificates in local development
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing environment variables!');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

async function enrichYoannProfile() {
    console.log('🔄 Enriching Yoann\'s profile from BigQuery...\n');

    const email = 'yoann.leny@monks.com';

    // Step 1: Check current profile
    console.log('📊 Step 1: Current Profile');
    console.log('─'.repeat(60));
    const { data: currentProfile, error: profileError } = await supabase
        .from('user_profiles')
        .select('*')
        .eq('email', email)
        .single();

    if (profileError) {
        console.error('❌ Error fetching profile:', profileError.message);
        return;
    }

    console.log(`Email: ${currentProfile.email}`);
    console.log(`Name: ${currentProfile.name}`);
    console.log(`Title: ${currentProfile.title || 'NOT SET'}`);
    console.log(`Department: ${currentProfile.department || 'NOT SET'}`);
    console.log(`Team: ${currentProfile.team || 'NOT SET'}`);
    console.log(`Region: ${currentProfile.region || 'NOT SET'}`);
    console.log(`Country: ${currentProfile.country || 'NOT SET'}`);
    console.log(`Employee ID: ${currentProfile.employee_id || 'NOT SET'}`);
    console.log(`Profile Completeness: ${currentProfile.profile_completeness}%\n`);

    // Step 2: Check BigQuery data
    console.log('🔍 Step 2: BigQuery Data');
    console.log('─'.repeat(60));
    const { data: bqData, error: bqError } = await supabase
        .from('remote_employee_data')
        .select('*')
        .eq('email', email.toLowerCase())
        .single();

    if (bqError) {
        console.error('❌ Error fetching from BigQuery:', bqError.message);
        return;
    }

    if (!bqData) {
        console.log('⚠️  No data found in BigQuery for this email\n');
        return;
    }

    console.log(`Email: ${bqData.email}`);
    console.log(`Title: ${bqData.title}`);
    console.log(`Department: ${bqData.department}`);
    console.log(`Team: ${bqData.team}`);
    console.log(`Region: ${bqData.region}`);
    console.log(`Country: ${bqData.country}`);
    console.log(`Employee ID: ${bqData.employee_id}`);
    console.log(`Manager Email: ${bqData.manager_email}`);
    console.log(`Manager Name: ${bqData.manager_name}\n`);

    // Step 3: Look up manager
    let managerId = null;
    if (bqData.manager_email) {
        console.log('👤 Step 3: Looking up Manager');
        console.log('─'.repeat(60));
        const { data: managerProfile } = await supabase
            .from('user_profiles')
            .select('id, name, email')
            .eq('email', bqData.manager_email.toLowerCase())
            .single();

        if (managerProfile) {
            managerId = managerProfile.id;
            console.log(`✅ Manager found: ${managerProfile.name} (${managerProfile.email})`);
            console.log(`   Manager ID: ${managerId}\n`);
        } else {
            console.log(`⚠️  Manager not found in system: ${bqData.manager_email}`);
            console.log(`   Manager will be linked when they sign up\n`);
        }
    }

    // Step 4: Update profile
    console.log('💾 Step 4: Updating Profile');
    console.log('─'.repeat(60));

    const { data: updatedProfile, error: updateError } = await supabase
        .from('user_profiles')
        .update({
            title: bqData.title,
            department: bqData.department,
            team: bqData.team,
            region: bqData.region,
            country: bqData.country,
            employee_id: bqData.employee_id,
            manager_id: managerId,
            profile_completeness: 50,
            updated_at: new Date().toISOString()
        })
        .eq('email', email)
        .select()
        .single();

    if (updateError) {
        console.error('❌ Error updating profile:', updateError.message);
        return;
    }

    console.log('✅ Profile updated successfully!\n');

    // Step 5: Verify update
    console.log('✅ Step 5: Updated Profile');
    console.log('─'.repeat(60));
    console.log(`Email: ${updatedProfile.email}`);
    console.log(`Name: ${updatedProfile.name}`);
    console.log(`Title: ${updatedProfile.title}`);
    console.log(`Department: ${updatedProfile.department}`);
    console.log(`Team: ${updatedProfile.team}`);
    console.log(`Region: ${updatedProfile.region}`);
    console.log(`Country: ${updatedProfile.country}`);
    console.log(`Employee ID: ${updatedProfile.employee_id}`);
    console.log(`Manager ID: ${updatedProfile.manager_id || 'Not linked yet'}`);
    console.log(`Profile Completeness: ${updatedProfile.profile_completeness}%\n`);

    console.log('═'.repeat(60));
    console.log('🎉 Profile Enrichment Complete!');
    console.log('═'.repeat(60));
    console.log('');
    console.log('📋 Summary:');
    console.log(`   ✅ Title: ${bqData.title}`);
    console.log(`   ✅ Department: ${bqData.department}`);
    console.log(`   ✅ Team: ${bqData.team}`);
    console.log(`   ✅ Location: ${bqData.country} (${bqData.region})`);
    console.log(`   ✅ Employee ID: ${bqData.employee_id}`);
    console.log(`   ${managerId ? '✅' : '⚠️ '} Manager: ${bqData.manager_name}${managerId ? '' : ' (not in system yet)'}`);
    console.log('');
    console.log('🔄 Refresh your profile page to see the changes!');
    console.log('');
}

// Run the enrichment
enrichYoannProfile()
    .then(() => {
        console.log('👍 Done!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    });
