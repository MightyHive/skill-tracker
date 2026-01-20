"use client";
import React, { useEffect, useState } from 'react';
import { supabase } from "@/lib/supabase";
import { UserCircle2, Shield, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { useRouter, useSearchParams } from "next/navigation";
import { Alert, AlertDescription } from "@/components/ui/alert";

export default function LoginPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Check for error messages from redirect
    useEffect(() => {
        const errorParam = searchParams.get("error");
        const messageParam = searchParams.get("message");

        if (errorParam === "invalid_domain") {
            setError(messageParam || "Only @monks.com email addresses are allowed");
        } else if (errorParam === "auth") {
            setError("Authentication failed. Please try again.");
        }
    }, [searchParams]);

    const handleOneLoginSignIn = async () => {
        try {
            setIsLoading(true);
            setError(null);

            const redirectTo = typeof window !== "undefined"
                ? `${window.location.origin}/auth/callback`
                : undefined;

            const { error } = await supabase.auth.signInWithSSO({
                domain: process.env.NEXT_PUBLIC_ONELOGIN_DOMAIN || 'monks.onelogin.com',
                options: {
                    redirectTo,
                }
            });

            if (error) {
                console.error("OneLogin SSO Error:", error);
                setError("Failed to sign in with OneLogin. Please try again.");
                toast.error("Failed to sign in with OneLogin");
            }
        } catch (error) {
            console.error("OneLogin SSO Exception:", error);
            setError("An unexpected error occurred. Please try again.");
            toast.error("An unexpected error occurred");
        } finally {
            setIsLoading(false);
        }
    };

    const handleGoogleSignIn = async () => {
        try {
            setIsLoading(true);
            setError(null);

            const redirectTo = typeof window !== "undefined"
                ? `${window.location.origin}/auth/callback`
                : undefined;

            const { error } = await supabase.auth.signInWithOAuth({
                provider: 'google',
                options: {
                    redirectTo,
                    queryParams: {
                        access_type: 'offline',
                        prompt: 'consent',
                        hd: 'monks.com', // Restrict to monks.com domain
                    },
                }
            });

            if (error) {
                console.error("Google OAuth Error:", error);
                setError("Failed to sign in with Google. Please try again.");
                toast.error("Failed to sign in with Google");
            }
        } catch (error) {
            console.error("Google OAuth Exception:", error);
            setError("An unexpected error occurred. Please try again.");
            toast.error("An unexpected error occurred");
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
            <Card className="w-full max-w-md p-8">
                <CardContent className="pt-6">
                    <div className="text-center mb-8">
                        <div className="w-16 h-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                            <UserCircle2 className="w-10 h-10 text-white" />
                        </div>
                        <h1 className="text-3xl font-bold text-gray-900 mb-2">
                            Skills & Certifications Tracker
                        </h1>
                        <p className="text-gray-600">
                            Sign in with your @monks.com account
                        </p>
                    </div>

                    {/* Error Alert */}
                    {error && (
                        <Alert variant="destructive" className="mb-6">
                            <AlertCircle className="h-4 w-4" />
                            <AlertDescription>{error}</AlertDescription>
                        </Alert>
                    )}

                    {/* OneLogin SSO Button */}
                    <Button
                        onClick={handleOneLoginSignIn}
                        disabled={isLoading}
                        className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50"
                        size="lg"
                    >
                        <Shield className="w-5 h-5 mr-2" />
                        {isLoading ? "Signing in..." : "Sign in with OneLogin"}
                    </Button>

                    {/* Divider */}
                    <div className="relative my-6">
                        <div className="absolute inset-0 flex items-center">
                            <div className="w-full border-t border-gray-300"></div>
                        </div>
                        <div className="relative flex justify-center text-sm">
                            <span className="px-2 bg-white text-gray-500">OR</span>
                        </div>
                    </div>

                    {/* Google OAuth Button */}
                    <Button
                        onClick={handleGoogleSignIn}
                        disabled={isLoading}
                        className="w-full disabled:opacity-50"
                        size="lg"
                        variant="outline"
                    >
                        <svg className="w-5 h-5 mr-2" viewBox="0 0 24 24">
                            <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                            <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                            <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                            <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                        </svg>
                        {isLoading ? "Signing in..." : "Sign in with Google"}
                    </Button>

                    {/* Domain Restriction Notice */}
                    <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
                        <p className="text-sm text-blue-800 text-center font-medium">
                            🔒 Only @monks.com email addresses are allowed
                        </p>
                        <p className="text-xs text-blue-600 text-center mt-1">
                            Email domain validation is enforced for security
                        </p>
                    </div>

                    {/* Additional Info */}
                    <div className="mt-4 text-center">
                        <p className="text-xs text-gray-500">
                            By signing in, you agree to our terms and privacy policy
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
