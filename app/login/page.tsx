"use client";

import { signIn } from "next-auth/react";
import { UserCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function LoginPage() {
    const handleGoogleSignIn = () => {
        const callbackUrl = typeof window !== "undefined"
            ? `${window.location.origin}/`
            : "/";
        signIn("google", { callbackUrl });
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

                    <Button
                        onClick={handleGoogleSignIn}
                        className="w-full"
                        size="lg"
                    >
                        Sign in with Google
                    </Button>

                    <div className="mt-6 p-4 bg-blue-50 rounded-lg">
                        <p className="text-sm text-blue-800 text-center">
                            Only @monks.com email addresses are allowed
                        </p>
                    </div>
                </CardContent>
            </Card>
        </div>
    );
}
