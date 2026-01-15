"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { AlertCircle } from "lucide-react";

export default function DashboardError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        if (process.env.NODE_ENV === "development") {
            console.error("Dashboard error:", error);
        }
    }, [error]);

    return (
        <div className="flex items-center justify-center min-h-[60vh] p-8">
            <div className="max-w-md w-full bg-white rounded-2xl shadow-lg p-8 border border-[#E2E8F0] text-center">
                <div className="w-14 h-14 bg-red-50 rounded-xl flex items-center justify-center mx-auto mb-4">
                    <AlertCircle className="w-7 h-7 text-red-600" />
                </div>
                <h3 className="text-xl font-black text-[#0F172A] mb-2">
                    Dashboard Error
                </h3>
                <p className="text-[#64748B] text-sm mb-6">
                    Unable to load dashboard content.
                </p>
                <Button
                    onClick={reset}
                    className="w-full bg-[#2563EB] hover:bg-[#1D4ED8] h-11 rounded-xl text-sm font-black"
                >
                    Retry
                </Button>
            </div>
        </div>
    );
}
