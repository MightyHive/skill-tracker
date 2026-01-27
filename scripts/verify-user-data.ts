import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables from .env.local
config({ path: '.env.local' });

// Workaround for self-signed certificates in local development
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

/**
 * Verify User Data Script
 * 
 * Purpose: Check current state of user data and skill catalog
 * This is a read-only script to help you understand what data exists
 */

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing environment variables!');
    console.error('Required: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

async function verifyData() {
    console.log('🔍 Verifying User Data and Skills...\n');

    // User Profiles
    console.log('👥 USER PROFILES');
    const { count: userCount, error: userError } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

    if (userError) {
        console.error('   ❌ Error:', userError.message);
    } else {
        console.log(`   Total: ${userCount}`);

        if (userCount && userCount > 0) {
            // Get sample users
            const { data: sampleUsers } = await supabase
                .from('user_profiles')
                .select('id, email, name, role, team')
                .limit(5);

            console.log('   Sample users:');
            sampleUsers?.forEach(u => {
                console.log(`     - ${u.name} (${u.email}) - ${u.role}`);
            });
        }
    }

    // User Skills
    console.log('\n📊 USER SKILLS');
    const { count: skillsCount, error: skillsError } = await supabase
        .from('user_skills')
        .select('*', { count: 'exact', head: true });

    if (skillsError) {
        console.error('   ❌ Error:', skillsError.message);
    } else {
        console.log(`   Total: ${skillsCount}`);

        // Count unique users with skills
        const { data: uniqueUsers } = await supabase
            .from('user_skills')
            .select('user_id');

        const uniqueCount = new Set(uniqueUsers?.map(s => s.user_id)).size;
        console.log(`   Users with skills: ${uniqueCount}`);
    }

    // User Certifications
    console.log('\n🎓 USER CERTIFICATIONS');
    const { count: certsCount, error: certsError } = await supabase
        .from('user_certifications')
        .select('*', { count: 'exact', head: true });

    if (certsError) {
        console.error('   ❌ Error:', certsError.message);
    } else {
        console.log(`   Total: ${certsCount}`);
    }

    // Skill Catalog
    console.log('\n📚 SKILL CATALOG (WILL BE PRESERVED)');
    const { count: catalogCount, error: catalogError } = await supabase
        .from('skill_catalog')
        .select('*', { count: 'exact', head: true });

    if (catalogError) {
        console.error('   ❌ Error:', catalogError.message);
    } else {
        console.log(`   Total skills: ${catalogCount}`);

        // Get category breakdown
        const { data: categories } = await supabase
            .from('skill_catalog')
            .select('category');

        const categoryCount = categories?.reduce((acc, s) => {
            acc[s.category] = (acc[s.category] || 0) + 1;
            return acc;
        }, {} as Record<string, number>);

        console.log('   By category:');
        Object.entries(categoryCount || {}).forEach(([cat, count]) => {
            console.log(`     - ${cat}: ${count}`);
        });
    }

    // Auth Users
    console.log('\n🔐 AUTH USERS');
    const { data: authData, error: authError } = await supabase.auth.admin.listUsers();

    if (authError) {
        console.error('   ❌ Error:', authError.message);
    } else {
        console.log(`   Total: ${authData.users.length}`);

        if (authData.users.length > 0 && authData.users.length <= 10) {
            console.log('   Users:');
            authData.users.forEach(u => {
                console.log(`     - ${u.email} (${u.id})`);
            });
        }
    }

    // Summary
    console.log('\n' + '='.repeat(60));
    console.log('📋 SUMMARY');
    console.log('='.repeat(60));
    console.log(`User Profiles:      ${userCount || 0}`);
    console.log(`User Skills:        ${skillsCount || 0}`);
    console.log(`Certifications:     ${certsCount || 0}`);
    console.log(`Auth Users:         ${authData?.users.length || 0}`);
    console.log(`Skill Catalog:      ${catalogCount || 0} ✅ (will be preserved)`);
    console.log('='.repeat(60));

    if ((userCount || 0) > 0) {
        console.log('\n⚠️  User data exists. Run cleanup-user-data.ts to remove it.');
    } else {
        console.log('\n✅ No user data found. Database is clean!');
    }
}

// Run the verification
verifyData()
    .then(() => {
        console.log('\n👍 Verification complete!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Fatal error:', error);
        process.exit(1);
    });
