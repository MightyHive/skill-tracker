import { createClient } from '@supabase/supabase-js';
import { config } from 'dotenv';

// Load environment variables from .env.local
config({ path: '.env.local' });

// Workaround for self-signed certificates in local development
process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';

/**
 * User Data Cleanup Script
 * 
 * Purpose: Remove all user-related data while preserving skill_catalog
 * 
 * This script will:
 * 1. Delete all user_certifications
 * 2. Delete all user_skills
 * 3. Delete all user_profiles
 * 4. Delete all auth.users (requires service role)
 * 5. Verify cleanup and preserve skill_catalog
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

async function cleanupUserData() {
    console.log('🚀 Starting User Data Cleanup...\n');

    // Phase 1: Pre-cleanup stats
    console.log('📊 Phase 1: Gathering statistics...');

    const { count: userCount } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

    const { count: skillsCount } = await supabase
        .from('user_skills')
        .select('*', { count: 'exact', head: true });

    const { count: certsCount } = await supabase
        .from('user_certifications')
        .select('*', { count: 'exact', head: true });

    const { count: catalogCount } = await supabase
        .from('skill_catalog')
        .select('*', { count: 'exact', head: true });

    console.log(`   Users: ${userCount}`);
    console.log(`   User Skills: ${skillsCount}`);
    console.log(`   Certifications: ${certsCount}`);
    console.log(`   Skill Catalog: ${catalogCount}\n`);

    // Confirmation prompt
    console.log('⚠️  WARNING: This will delete ALL user data!');
    console.log('   - All user profiles');
    console.log('   - All user skills assessments');
    console.log('   - All user certifications');
    console.log('   - All auth.users records');
    console.log('   ');
    console.log('   ✅ Skill catalog will be PRESERVED');
    console.log('   ');
    console.log('   Press Ctrl+C to cancel, or wait 5 seconds to continue...\n');

    await new Promise(resolve => setTimeout(resolve, 5000));

    // Phase 2: Delete user data from application tables
    console.log('🗑️  Phase 2: Deleting application user data...');

    // Delete certifications
    console.log('   Deleting certifications...');
    const { error: certError } = await supabase
        .from('user_certifications')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all (using dummy condition)

    if (certError) {
        console.error('   ❌ Error deleting certifications:', certError.message);
    } else {
        console.log('   ✓ Certifications deleted');
    }

    // Delete user skills
    console.log('   Deleting user skills...');
    const { error: skillsError } = await supabase
        .from('user_skills')
        .delete()
        .neq('user_id', '00000000-0000-0000-0000-000000000000'); // Delete all

    if (skillsError) {
        console.error('   ❌ Error deleting user skills:', skillsError.message);
    } else {
        console.log('   ✓ User skills deleted');
    }

    // Delete user profiles
    console.log('   Deleting user profiles...');
    const { error: profilesError } = await supabase
        .from('user_profiles')
        .delete()
        .neq('id', '00000000-0000-0000-0000-000000000000'); // Delete all

    if (profilesError) {
        console.error('   ❌ Error deleting user profiles:', profilesError.message);
    } else {
        console.log('   ✓ User profiles deleted');
    }

    // Phase 3: Clean up auth.users
    console.log('\n🔐 Phase 3: Cleaning auth.users...');
    console.log('   Fetching all auth users...');

    const { data: authData, error: listError } = await supabase.auth.admin.listUsers();

    if (listError) {
        console.error('   ❌ Error listing auth users:', listError.message);
    } else {
        const authUsers = authData.users;
        console.log(`   Found ${authUsers.length} auth users to delete`);

        let deletedCount = 0;
        let errorCount = 0;

        for (const user of authUsers) {
            const { error: deleteError } = await supabase.auth.admin.deleteUser(user.id);
            if (deleteError) {
                console.error(`   ❌ Failed to delete ${user.email}:`, deleteError.message);
                errorCount++;
            } else {
                console.log(`   ✓ Deleted ${user.email}`);
                deletedCount++;
            }

            // Small delay to avoid rate limiting
            await new Promise(resolve => setTimeout(resolve, 100));
        }

        console.log(`   Summary: ${deletedCount} deleted, ${errorCount} errors`);
    }

    // Phase 4: Verification
    console.log('\n✅ Phase 4: Post-cleanup verification...');

    const { count: finalUserCount } = await supabase
        .from('user_profiles')
        .select('*', { count: 'exact', head: true });

    const { count: finalSkillsCount } = await supabase
        .from('user_skills')
        .select('*', { count: 'exact', head: true });

    const { count: finalCertsCount } = await supabase
        .from('user_certifications')
        .select('*', { count: 'exact', head: true });

    const { count: finalCatalogCount } = await supabase
        .from('skill_catalog')
        .select('*', { count: 'exact', head: true });

    console.log(`   Users remaining: ${finalUserCount ?? 'unknown'}`);
    console.log(`   User Skills remaining: ${finalSkillsCount ?? 'unknown'}`);
    console.log(`   Certifications remaining: ${finalCertsCount ?? 'unknown'}`);
    console.log(`   Skill Catalog preserved: ${finalCatalogCount ?? 'unknown'}\n`);

    // Final status
    if ((finalUserCount ?? 0) === 0 && (finalSkillsCount ?? 0) === 0 && (finalCertsCount ?? 0) === 0) {
        console.log('🎉 Cleanup completed successfully!');
        console.log(`   ✓ All user data removed`);
        console.log(`   ✓ Skill catalog preserved (${finalCatalogCount ?? 0} skills)`);
    } else {
        console.log('⚠️  Cleanup incomplete. Some records may remain:');
        if ((finalUserCount ?? 0) > 0) console.log(`   - ${finalUserCount} user profiles`);
        if ((finalSkillsCount ?? 0) > 0) console.log(`   - ${finalSkillsCount} user skills`);
        if ((finalCertsCount ?? 0) > 0) console.log(`   - ${finalCertsCount} certifications`);
        console.log('   Please check manually or re-run the script.');
    }

    console.log('\n📋 Next Steps:');
    console.log('   1. Verify skill catalog is intact:');
    console.log('      SELECT COUNT(*) FROM skill_catalog;');
    console.log('   2. If you created backups, drop them when ready:');
    console.log('      DROP TABLE user_profiles_backup CASCADE;');
    console.log('      DROP TABLE user_skills_backup CASCADE;');
    console.log('      DROP TABLE user_certifications_backup CASCADE;');
    console.log('   3. Update or remove seed files if needed:');
    console.log('      - migrations/007_seed_company_users.sql');
    console.log('      - scripts/seed-company-users.ts');
    console.log('      - scripts/company_users.csv');
}

// Run the cleanup function
cleanupUserData()
    .then(() => {
        console.log('\n👍 Script completed!');
        process.exit(0);
    })
    .catch((error) => {
        console.error('\n💥 Fatal error:', error);
        process.exit(1);
    });
