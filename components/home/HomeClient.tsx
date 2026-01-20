"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
    Award, BarChart3, Target, Upload, RefreshCw,
    Lightbulb, Trophy, ChevronRight
} from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";

type HomeClientProps = {
    user: {
        id: string;
        name: string;
        role: string;
    };
};

export function HomeClient({ user }: HomeClientProps) {
    const router = useRouter();
    const [stats, setStats] = useState({
        totalSkills: 0,
        informedSkills: 0,
        wantToLearnSkills: 0,
        certifications: {
            expiringSoon: 0,
            expiring90: 0,
            valid: 0,
            total: 0,
            missingUpload: 0,
        },
        staleSkills: 0,
        lastUpdated: new Date(),
    });
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadDashboardData();
    }, [user.id]);

    const loadDashboardData = async () => {
        try {
            setLoading(true);

            // Fetch both catalog and user skills in parallel
            const [catalog, userSkills] = await Promise.all([
                apiCall("/api/skills/catalog"),
                apiCall(`/api/skills/user/${user.id}`)
            ]);

            // Include proficiency = 0 (explicit "None") as informed
            const informedSkills = userSkills.filter((s: any) => s.proficiency != null && s.proficiency >= 0);
            const wantToLearnSkills = userSkills.filter((s: any) => s.wantToLearn);

            // Check for stale skills (not updated in 6+ months)
            const sixMonthsAgo = new Date();
            sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
            const staleSkills = userSkills.filter(
                (s: any) =>
                    new Date(s.lastUpdated) < sixMonthsAgo && s.proficiency > 0
            );

            // Load certifications
            const certifications = await apiCall(`/api/certifications/user/${user.id}`);
            const now = new Date();
            const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
            const in90Days = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

            const expiringSoon = certifications.filter((c: any) => {
                if (!c.expirationDate) return false;
                const expDate = new Date(c.expirationDate);
                return expDate > now && expDate <= in30Days;
            });

            const expiring90 = certifications.filter((c: any) => {
                if (!c.expirationDate) return false;
                const expDate = new Date(c.expirationDate);
                return expDate > in30Days && expDate <= in90Days;
            });

            const validCerts = certifications.filter((c: any) => {
                if (!c.expirationDate) return true;
                return new Date(c.expirationDate) > now;
            });

            const missingUpload = certifications.filter((c: any) => !c.fileUrl).length;

            setStats({
                totalSkills: catalog.length,
                informedSkills: informedSkills.length,
                wantToLearnSkills: wantToLearnSkills.length,
                certifications: {
                    expiringSoon: expiringSoon.length,
                    expiring90: expiring90.length,
                    valid: validCerts.length,
                    total: certifications.length,
                    missingUpload: missingUpload,
                },
                staleSkills: staleSkills.length,
                lastUpdated: new Date(),
            });
        } catch (error: any) {
            console.error("Error loading dashboard:", error);
            toast.error("Failed to load dashboard data");
        } finally {
            setLoading(false);
        }
    };

    const skillCompletionPercent =
        stats.totalSkills > 0
            ? Math.round((stats.informedSkills / stats.totalSkills) * 100)
            : 0;

    const missingSkills = stats.totalSkills - stats.informedSkills;
    const missingPercent = stats.totalSkills > 0
        ? 100 - skillCompletionPercent
        : 0;

    if (loading) {
        return (
            <div className="flex items-center justify-center py-12">
                <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
            </div>
        );
    }

    return (
        <div className="space-y-6 max-w-7xl">
            {/* Welcome Header */}
            <Card className="border-0 shadow-sm">
                <CardContent className="pt-6">
                    <h1 className="text-3xl font-bold text-gray-900 mb-2">
                        Welcome back, {user.name}! 👋
                    </h1>
                    <p className="text-sm text-gray-500">
                        Last updated: {stats.lastUpdated.toLocaleDateString()}
                    </p>
                </CardContent>
            </Card>

            {/* Skill Completion Status */}
            <div>
                <div className="flex items-center gap-2 mb-4">
                    <BarChart3 className="w-5 h-5 text-gray-700" />
                    <h2 className="text-lg font-bold text-gray-900">
                        Skill Completion Status
                    </h2>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {/* Total */}
                    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="pt-6 pb-6 text-center">
                            <BarChart3 className="w-5 h-5 text-blue-500 mx-auto mb-3" />
                            <div className="text-5xl font-bold text-blue-500 mb-2">
                                {stats.totalSkills}
                            </div>
                            <div className="text-sm font-semibold text-gray-900">TOTAL</div>
                        </CardContent>
                    </Card>

                    {/* Completed */}
                    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="pt-6 pb-6 text-center">
                            <div className="text-5xl font-bold text-teal-500 mb-2">
                                {stats.informedSkills}
                            </div>
                            <div className="text-sm font-semibold text-gray-900 mb-1">
                                COMPLETED
                            </div>
                            <div className="text-xs text-gray-500">
                                ({skillCompletionPercent}%)
                            </div>
                        </CardContent>
                    </Card>

                    {/* Missing */}
                    <Card className="border-0 shadow-sm hover:shadow-md transition-shadow">
                        <CardContent className="pt-6 pb-6 text-center">
                            <div className="text-5xl font-bold text-orange-500 mb-2">
                                {missingSkills}
                            </div>
                            <div className="text-sm font-semibold text-gray-900 mb-1">
                                MISSING
                            </div>
                            <div className="text-xs text-gray-500">
                                ({missingPercent}%)
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Overall Progress Bar */}
                <Card className="border-0 shadow-sm mt-4">
                    <CardContent className="pt-4 pb-4">
                        <div className="flex items-center justify-between mb-2">
                            <span className="text-sm font-medium text-gray-700">
                                Overall Progress
                            </span>
                            <span className="text-sm font-bold text-blue-600">
                                {skillCompletionPercent}%
                            </span>
                        </div>
                        <Progress value={skillCompletionPercent} className="h-3" />
                    </CardContent>
                </Card>
            </div>

            {/* Quick Actions */}
            <Card className="border-0 shadow-sm">
                <CardContent className="pt-6 space-y-3">
                    <h3 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h3>

                    {/* Complete missing skills */}
                    <button
                        onClick={() => router.push("/skills?filter=not-informed")}
                        className="w-full flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <Target className="w-5 h-5 text-blue-600" />
                            <span className="text-sm font-medium text-gray-900">
                                Complete missing skills
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge className="bg-blue-600 text-white rounded-full px-2.5 py-0.5 text-xs font-semibold">
                                {missingSkills}
                            </Badge>
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                        </div>
                    </button>

                    {/* Update stale skills */}
                    <button
                        onClick={() => router.push("/skills")}
                        className="w-full flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <RefreshCw className="w-5 h-5 text-blue-600" />
                            <span className="text-sm font-medium text-gray-900">
                                Update stale skills (6mo+)
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge className="bg-blue-600 text-white rounded-full px-2.5 py-0.5 text-xs font-semibold">
                                {stats.staleSkills}
                            </Badge>
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                        </div>
                    </button>

                    {/* Upload pending certificate */}
                    <button
                        onClick={() => router.push("/certifications")}
                        className="w-full flex items-center justify-between p-4 bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
                    >
                        <div className="flex items-center gap-3">
                            <Upload className="w-5 h-5 text-blue-600" />
                            <span className="text-sm font-medium text-gray-900">
                                Upload pending certificate
                            </span>
                        </div>
                        <div className="flex items-center gap-2">
                            <Badge className="bg-blue-600 text-white rounded-full px-2.5 py-0.5 text-xs font-semibold">
                                {stats.certifications.missingUpload}
                            </Badge>
                            <ChevronRight className="w-4 h-4 text-gray-400" />
                        </div>
                    </button>
                </CardContent>
            </Card>
        </div>
    );
}
