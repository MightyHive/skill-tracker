#!/bin/bash

# RLS Security Fix - Quick Apply Script
# This script helps you apply the RLS security migration to your Supabase database

echo "🔒 RLS Security Fix - Migration Script"
echo "======================================"
echo ""
echo "This will enable Row Level Security on:"
echo "  1. wrappers_fdw_stats (admin-only)"
echo "  2. v_managers (authenticated users)"
echo "  3. v_managers_with_reports (authenticated users)"
echo ""
echo "Choose how to apply the migration:"
echo ""
echo "Option 1: Copy SQL to clipboard (recommended)"
echo "Option 2: Show SQL in terminal"
echo "Option 3: Cancel"
echo ""
read -p "Enter your choice (1-3): " choice

case $choice in
  1)
    if command -v pbcopy &> /dev/null; then
      cat migrations/013_enable_rls_security.sql | pbcopy
      echo ""
      echo "✅ SQL copied to clipboard!"
      echo ""
      echo "Next steps:"
      echo "1. Open your Supabase dashboard"
      echo "2. Go to SQL Editor"
      echo "3. Paste (Cmd+V) and click 'Run'"
      echo ""
    elif command -v xclip &> /dev/null; then
      cat migrations/013_enable_rls_security.sql | xclip -selection clipboard
      echo ""
      echo "✅ SQL copied to clipboard!"
      echo ""
      echo "Next steps:"
      echo "1. Open your Supabase dashboard"
      echo "2. Go to SQL Editor"
      echo "3. Paste (Ctrl+V) and click 'Run'"
      echo ""
    else
      echo ""
      echo "⚠️  Clipboard command not found. Showing SQL instead:"
      echo ""
      cat migrations/013_enable_rls_security.sql
      echo ""
    fi
    ;;
  2)
    echo ""
    echo "📄 Migration SQL:"
    echo "================"
    cat migrations/013_enable_rls_security.sql
    echo ""
    echo "Copy this SQL and run it in your Supabase SQL Editor"
    echo ""
    ;;
  3)
    echo ""
    echo "❌ Cancelled"
    echo ""
    exit 0
    ;;
  *)
    echo ""
    echo "❌ Invalid choice"
    echo ""
    exit 1
    ;;
esac

echo "📚 For more information, see: RLS_SECURITY_FIX.md"
echo ""
