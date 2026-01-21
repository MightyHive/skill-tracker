"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";

export default function Error({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        // SECURITY: Only log detailed errors in development
        // In production, log minimal info for monitoring without exposing sensitive data
        if (process.env.NODE_ENV === "development") {
            console.error("Error boundary caught:", error);
        } else {
            // Production: Log minimal error info (can be sent to monitoring service)
            console.error("Application error:", {
                digest: error.digest,
                timestamp: new Date().toISOString(),
                // Do NOT log error.message or stack trace in production
            });
        }
    }, [error]);

    return (
        <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC] p-4">
            <div className="max-w-md w-full bg-white rounded-3xl shadow-2xl p-10 border border-[#E2E8F0]">
                <div className="w-16 h-16 bg-red-50 rounded-2xl flex items-center justify-center mx-auto mb-6">
                    <AlertCircle className="w-8 h-8 text-red-600" />
                </div>                <h2 className="text-2xl font-black text-[#0F172A] text-center mb-3">
                    Something went wrong
                </h2>
                <p className="text-[#64748B] text-center mb-8 font-medium">
                    We encountered an unexpected error. Please try again or contact support if the problem persists.
                </p>
                <div className="flex gap-3">
                    <Button
                        onClick={reset}
                        className="flex-1 bg-[#2563EB] hover:bg-[#1D4ED8] h-12 rounded-2xl text-sm font-black uppercase tracking-widest"
                    >
                        Try Again
                    </Button>
                    <Button
                        variant="outline"
                        onClick={() => window.location.href = "/"}
                        className="flex-1 h-12 rounded-2xl text-sm font-black uppercase tracking-widest"
                    >
                        Go Home
                    </Button>
                </div>
                {process.env.NODE_ENV === "development" && error.message && (
                    <div className="mt-6 p-4 bg-red-50 rounded-xl">
                        <p className="text-xs font-mono text-red-900 break-all">
                            {error.message}
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
}
