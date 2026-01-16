'use client';

import { useEffect, useState } from 'react';
import { createBrowserClient } from '@supabase/ssr';

interface DebugInfo {
    userId: string | null;
    email: string | null;
    role: string | null;
    cookies: string[];
    isAuthenticated: boolean;
    pathname: string;
}

/**
 * Admin Debug Bar
 * 
 * Shows current session status, cookies, and user info
 * Only visible to admins in development mode
 * 
 * Usage: Add <DebugBar /> to your root layout
 */
export function DebugBar() {
    const [isVisible, setIsVisible] = useState(false);
    const [isExpanded, setIsExpanded] = useState(false);
    const [debugInfo, setDebugInfo] = useState<DebugInfo>({
        userId: null,
        email: null,
        role: null,
        cookies: [],
        isAuthenticated: false,
        pathname: ''
    });

    useEffect(() => {
        // Only show in development
        if (process.env.NODE_ENV !== 'development') {
            return;
        }

        const checkSession = async () => {
            try {
                const supabase = createBrowserClient(
                    process.env.NEXT_PUBLIC_SUPABASE_URL!,
                    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
                );

                const { data: { user } } = await supabase.auth.getUser();

                // Get all cookies
                const cookies = document.cookie.split(';').map(c => c.trim());

                // Get current path
                const pathname = window.location.pathname;

                setDebugInfo({
                    userId: user?.id || null,
                    email: user?.email || null,
                    role: user?.user_metadata?.role || null,
                    cookies,
                    isAuthenticated: !!user,
                    pathname
                });

                // Auto-show for admins or if there's an auth issue
                if (user?.user_metadata?.role === 'admin' || !user) {
                    setIsVisible(true);
                }
            } catch (error) {
                console.error('Debug bar error:', error);
            }
        };

        checkSession();

        // Update on pathname change
        const interval = setInterval(checkSession, 2000);
        return () => clearInterval(interval);
    }, []);

    if (!isVisible) {
        return null;
    }

    const toggleExpanded = () => setIsExpanded(!isExpanded);

    return (
        <div
            className="fixed bottom-0 left-0 right-0 z-50 bg-gradient-to-r from-purple-900 to-indigo-900 text-white shadow-2xl border-t-2 border-purple-500"
            style={{ fontFamily: 'monospace' }}
        >
            {/* Minimized Bar */}
            <div
                className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-purple-800 transition-colors"
                onClick={toggleExpanded}
            >
                <div className="flex items-center gap-4">
                    <span className="text-xl">🐛</span>
                    <div className="text-sm">
                        <span className="font-bold">DEBUG MODE</span>
                        <span className="mx-2">|</span>
                        <span className={debugInfo.isAuthenticated ? 'text-green-400' : 'text-red-400'}>
                            {debugInfo.isAuthenticated ? '✓ Authenticated' : '✗ Not Authenticated'}
                        </span>
                        {debugInfo.email && (
                            <>
                                <span className="mx-2">|</span>
                                <span className="text-yellow-300">{debugInfo.email}</span>
                            </>
                        )}
                        {debugInfo.role && (
                            <>
                                <span className="mx-2">|</span>
                                <span className="text-blue-300">{debugInfo.role}</span>
                            </>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-gray-300">{isExpanded ? '▼' : '▲'} Click to {isExpanded ? 'collapse' : 'expand'}</span>
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            setIsVisible(false);
                        }}
                        className="px-2 py-1 bg-red-600 hover:bg-red-700 rounded text-xs transition-colors"
                    >
                        Hide
                    </button>
                </div>
            </div>

            {/* Expanded Details */}
            {isExpanded && (
                <div className="px-4 pb-4 pt-2 border-t border-purple-700 max-h-96 overflow-y-auto">
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                        {/* User Info */}
                        <div className="bg-purple-800 bg-opacity-50 rounded p-3">
                            <h3 className="font-bold text-yellow-300 mb-2 flex items-center gap-2">
                                👤 User Info
                            </h3>
                            <div className="space-y-1 text-xs">
                                <div>
                                    <span className="text-gray-300">ID:</span>{' '}
                                    <span className="text-white font-mono">
                                        {debugInfo.userId || 'Not authenticated'}
                                    </span>
                                </div>
                                <div>
                                    <span className="text-gray-300">Email:</span>{' '}
                                    <span className="text-white">{debugInfo.email || 'N/A'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-300">Role:</span>{' '}
                                    <span className="text-white font-bold">{debugInfo.role || 'N/A'}</span>
                                </div>
                                <div>
                                    <span className="text-gray-300">Path:</span>{' '}
                                    <span className="text-white font-mono text-xs">{debugInfo.pathname}</span>
                                </div>
                            </div>
                        </div>

                        {/* Cookies */}
                        <div className="bg-purple-800 bg-opacity-50 rounded p-3">
                            <h3 className="font-bold text-yellow-300 mb-2 flex items-center gap-2">
                                🍪 Cookies ({debugInfo.cookies.length})
                            </h3>
                            <div className="space-y-1 text-xs max-h-32 overflow-y-auto">
                                {debugInfo.cookies.length > 0 ? (
                                    debugInfo.cookies.map((cookie, i) => {
                                        const [name, ...rest] = cookie.split('=');
                                        const value = rest.join('=');
                                        return (
                                            <div key={i} className="flex items-start gap-1">
                                                <span className="text-gray-300 min-w-fit">{name}:</span>
                                                <span className="text-white truncate font-mono text-xs">
                                                    {value.substring(0, 30)}...
                                                </span>
                                            </div>
                                        );
                                    })
                                ) : (
                                    <div className="text-gray-400">No cookies found</div>
                                )}
                            </div>
                        </div>

                        {/* Actions */}
                        <div className="bg-purple-800 bg-opacity-50 rounded p-3">
                            <h3 className="font-bold text-yellow-300 mb-2 flex items-center gap-2">
                                ⚡ Quick Actions
                            </h3>
                            <div className="space-y-2">
                                <button
                                    onClick={async () => {
                                        const supabase = createBrowserClient(
                                            process.env.NEXT_PUBLIC_SUPABASE_URL!,
                                            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
                                        );
                                        await supabase.auth.signOut();
                                        window.location.href = '/login';
                                    }}
                                    className="w-full px-3 py-1.5 bg-red-600 hover:bg-red-700 rounded text-sm transition-colors"
                                >
                                    🚪 Sign Out
                                </button>
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(debugInfo.userId || '');
                                        alert('User ID copied!');
                                    }}
                                    className="w-full px-3 py-1.5 bg-blue-600 hover:bg-blue-700 rounded text-sm transition-colors"
                                    disabled={!debugInfo.userId}
                                >
                                    📋 Copy User ID
                                </button>
                                <button
                                    onClick={() => {
                                        window.open('/api/test/login', '_blank');
                                    }}
                                    className="w-full px-3 py-1.5 bg-green-600 hover:bg-green-700 rounded text-sm transition-colors"
                                >
                                    🧪 View Test Users
                                </button>
                                <a
                                    href="/api/test/login"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="block w-full px-3 py-1.5 bg-purple-600 hover:bg-purple-700 rounded text-sm text-center transition-colors"
                                >
                                    🔓 Mock Login API
                                </a>
                            </div>
                        </div>
                    </div>

                    {/* Instructions */}
                    <div className="mt-4 p-3 bg-indigo-900 bg-opacity-50 rounded border border-indigo-700">
                        <h4 className="font-bold text-sm mb-2 text-yellow-300">💡 Debug Tips:</h4>
                        <ul className="text-xs space-y-1 text-gray-200">
                            <li>• This bar auto-shows for admins or when not authenticated</li>
                            <li>• Click "View Test Users" to see all available test accounts</li>
                            <li>• Use curl or Postman to POST to /api/test/login with employee_id</li>
                            <li>• Check browser console for detailed middleware logs</li>
                            <li>• Updates every 2 seconds automatically</li>
                        </ul>
                    </div>
                </div>
            )}
        </div>
    );
}
