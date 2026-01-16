#!/usr/bin/env ts-node

/**
 * RLS Policies Verification Script
 * 
 * This script checks if all required tables have correct RLS policies
 * for standard users, managers, and admins.
 * 
 * Usage:
 *   npm run verify-rls
 * 
 * Or directly:
 *   npx ts-node scripts/verify-rls-policies.ts
 */

import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

// Load environment variables
dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
    console.error('❌ Missing environment variables!');
    console.error('Required: NEXT_PUBLIC_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY');
    process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
        autoRefreshToken: false,
        persistSession: false
    }
});

// Define expected tables and their required policies
const TABLES_TO_CHECK = [
    'user_profiles',
    'skill_catalog',
    'user_skills',
    'user_certifications'
];

// Expected policy patterns
const EXPECTED_POLICIES = {
    user_profiles: [
        {
            name: 'Profiles readable by self or admins',
            command: 'SELECT',
            description: 'Users can read their own profile or if they are admin/manager'
        },
        {
            name: 'Profiles updatable by self or admins',
            command: 'UPDATE',
            description: 'Users can update their own profile or admins can update any'
        }
    ],
    skill_catalog: [
        {
            name: 'Skills readable by all',
            command: 'SELECT',
            description: 'All authenticated users can read skills catalog'
        },
        {
            name: 'Skills writable by admins',
            command: 'ALL',
            description: 'Only admins can insert/update/delete skills'
        }
    ],
    user_skills: [
        {
            name: 'User skills readable by owner or admins',
            command: 'SELECT',
            description: 'Users can read their own skills, admins/managers can read all'
        },
        {
            name: 'User skills writable by owner',
            command: 'ALL',
            description: 'Users can manage their own skills'
        }
    ],
    user_certifications: [
        {
            name: 'Certs readable by owner or admins',
            command: 'SELECT',
            description: 'Users can read their own certs, admins/managers can read all'
        },
        {
            name: 'Certs writable by owner',
            command: 'ALL',
            description: 'Users can manage their own certifications'
        }
    ]
};

interface PolicyRow {
    schemaname: string;
    tablename: string;
    policyname: string;
    permissive: string;
    roles: string[];
    cmd: string;
    qual: string;
    with_check: string;
}

async function checkRLSEnabled(): Promise<Map<string, boolean>> {
    console.log('🔍 Checking if RLS is enabled on tables...\n');

    const results = new Map<string, boolean>();

    for (const table of TABLES_TO_CHECK) {
        const { data, error } = await supabase.rpc('pg_has_role', {
            role: 'authenticated',
            privilege: 'USAGE'
        }).single();

        // Check if RLS is enabled using pg_tables
        const { data: RLSData } = await supabase
            .from('pg_tables')
            .select('rowsecurity')
            .eq('schemaname', 'public')
            .eq('tablename', table)
            .single() as { data: { rowsecurity: boolean } | null };

        results.set(table, RLSData?.rowsecurity || false);
    }

    return results;
}

async function getPolicies(): Promise<PolicyRow[]> {
    console.log('📋 Fetching all RLS policies...\n');

    const { data, error } = await supabase
        .from('pg_policies')
        .select('*')
        .eq('schemaname', 'public')
        .in('tablename', TABLES_TO_CHECK);

    if (error) {
        console.error('❌ Error fetching policies:', error);
        return [];
    }

    return (data || []) as PolicyRow[];
}

async function checkHelperFunction(): Promise<boolean> {
    console.log('🔧 Checking for get_user_role helper function...\n');

    const { data, error } = await supabase.rpc('get_user_role', {
        user_id: '00000000-0000-0000-0000-000000000000' // Test with dummy ID
    });

    // If the function exists, it will return null for non-existent user
    // If it doesn't exist, we'll get an error
    return !error || error.code !== '42883'; // 42883 = function does not exist
}

function analyzePolicy(policy: PolicyRow): string {
    const checks: string[] = [];

    // Check if it uses the helper function
    const usesHelper = policy.qual?.includes('get_user_role') || false;
    if (usesHelper) {
        checks.push('✅ Uses helper function');
    } else if (policy.qual?.includes('user_profiles')) {
        checks.push('⚠️  May have circular dependency');
    }

    // Check for common patterns
    if (policy.qual?.includes('auth.uid()')) {
        checks.push('✅ Uses auth.uid()');
    }

    if (policy.qual?.includes('role')) {
        checks.push('✅ Checks user role');
    }

    return checks.join(', ') || 'ℹ️  Basic policy';
}

async function main() {
    console.log('═══════════════════════════════════════════════');
    console.log('🔒  RLS POLICIES VERIFICATION TOOL');
    console.log('═══════════════════════════════════════════════\n');

    // Step 1: Check RLS enabled
    console.log('━━━ Step 1: RLS Enabled Check ━━━');
    const rlsStatus = await checkRLSEnabled();

    let allRLSEnabled = true;
    for (const [table, enabled] of rlsStatus.entries()) {
        console.log(`${enabled ? '✅' : '❌'} ${table.padEnd(25)} RLS ${enabled ? 'ENABLED' : 'DISABLED'}`);
        if (!enabled) allRLSEnabled = false;
    }

    if (!allRLSEnabled) {
        console.log('\n⚠️  Warning: Some tables do not have RLS enabled!');
        console.log('   This is a security risk. Enable RLS with:');
        console.log('   ALTER TABLE table_name ENABLE ROW LEVEL SECURITY;\n');
    }

    // Step 2: Check helper function
    console.log('\n━━━ Step 2: Helper Function Check ━━━');
    const hasHelper = await checkHelperFunction();
    console.log(`${hasHelper ? '✅' : '❌'} get_user_role helper function ${hasHelper ? 'EXISTS' : 'MISSING'}`);

    if (!hasHelper) {
        console.log('\n⚠️  Critical: Helper function is missing!');
        console.log('   Run migration: migrations/003_fix_rls_circular_dependency.sql\n');
    }

    // Step 3: Check policies
    console.log('\n━━━ Step 3: Policies Check ━━━');
    const policies = await getPolicies();

    if (policies.length === 0) {
        console.log('❌ No policies found! This is a critical security issue.\n');
        process.exit(1);
    }

    // Group policies by table
    const policiesByTable = new Map<string, PolicyRow[]>();
    for (const policy of policies) {
        const existing = policiesByTable.get(policy.tablename) || [];
        existing.push(policy);
        policiesByTable.set(policy.tablename, existing);
    }

    // Analyze each table
    for (const table of TABLES_TO_CHECK) {
        console.log(`\n📊 Table: ${table}`);
        const tablePolicies = policiesByTable.get(table) || [];

        if (tablePolicies.length === 0) {
            console.log('   ❌ No policies found for this table!');
            continue;
        }

        console.log(`   Found ${tablePolicies.length} policies:`);

        for (const policy of tablePolicies) {
            const analysis = analyzePolicy(policy);
            console.log(`\n   📝 ${policy.policyname}`);
            console.log(`      Command: ${policy.cmd}`);
            console.log(`      Analysis: ${analysis}`);

            // Show a snippet of the policy
            if (policy.qual) {
                const snippet = policy.qual.substring(0, 100);
                console.log(`      Policy: ${snippet}${policy.qual.length > 100 ? '...' : ''}`);
            }
        }

        // Check against expected policies
        const expected = EXPECTED_POLICIES[table as keyof typeof EXPECTED_POLICIES];
        if (expected) {
            console.log(`\n   Expected policies: ${expected.length}`);
            console.log(`   Actual policies: ${tablePolicies.length}`);

            if (tablePolicies.length < expected.length) {
                console.log(`   ⚠️  Missing ${expected.length - tablePolicies.length} policy/policies`);
            }
        }
    }

    // Summary
    console.log('\n═══════════════════════════════════════════════');
    console.log('📊  SUMMARY');
    console.log('═══════════════════════════════════════════════');
    console.log(`Total tables checked: ${TABLES_TO_CHECK.length}`);
    console.log(`Tables with RLS: ${Array.from(rlsStatus.values()).filter(v => v).length}`);
    console.log(`Total policies found: ${policies.length}`);
    console.log(`Helper function: ${hasHelper ? '✅ Present' : '❌ Missing'}`);

    // Overall status
    const isHealthy = allRLSEnabled && hasHelper && policies.length >= 8;

    console.log(`\nOverall status: ${isHealthy ? '✅ HEALTHY' : '⚠️  NEEDS ATTENTION'}`);

    if (!isHealthy) {
        console.log('\n🔧  Recommended actions:');
        if (!allRLSEnabled) {
            console.log('   1. Enable RLS on all tables');
        }
        if (!hasHelper) {
            console.log('   2. Run migration 003 to create helper function');
        }
        if (policies.length < 8) {
            console.log('   3. Review and add missing policies');
        }
        console.log('\n📖  See: migrations/MIGRATION_STATUS.md for more info\n');
    } else {
        console.log('\n🎉  All checks passed! Your RLS setup looks good.\n');
    }
}

// Run the script
main().catch(error => {
    console.error('\n❌ Script failed:', error);
    process.exit(1);
});
