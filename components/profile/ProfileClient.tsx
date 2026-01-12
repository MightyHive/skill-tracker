"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    User, Mail, Briefcase, Users, MapPin, Loader2, Save,
    BarChart3, Target, Award, ChevronRight, BookOpen, Shield
} from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";
import { UserProfile, User as UserType, ProfileFormData } from "@/types";

interface ProfileClientProps {
    user: UserType;
}

export function ProfileClient({ user }: ProfileClientProps) {
    const router = useRouter();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState<ProfileFormData>({
        title: "",
        team: "",
        department: "",
        country: "",
        region: "",
    });

    const [stats, setStats] = useState({
        totalSkills: 0,
        informedSkills: 0,
        missingSkills: 0,
        wantToLearnSkills: 0,
        certifications: {
            expiringSoon: 0,
            expiring90: 0,
            valid: 0,
            missingUpload: 0,
        },
    });

    useEffect(() => {
        loadAllData();
    }, [user.id]);

    const loadAllData = async () => {
        try {
            setLoading(true);

            // Load profile and stats in parallel
            const [profileData, catalog, userSkills, certifications] = await Promise.all([
                apiCall(`/api/profiles/${user.id}`),
                apiCall("/api/skills/catalog"),
                apiCall(`/api/skills/user/${user.id}`),
                apiCall(`/api/certifications/user/${user.id}`)
            ]);

            setProfile(profileData);
            setFormData({
                title: profileData.title || "",
                team: profileData.team || "",
                department: profileData.department || "",
                country: profileData.country || "",
                region: profileData.region || "",
            });

            // Calculate stats
            const informedSkills = userSkills.filter((s: any) => s.proficiency != null && s.proficiency > 0);
            const wantToLearnSkills = userSkills.filter((s: any) => s.want_to_learn);

            const now = new Date();
            const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);
            const in90Days = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

            const expiringSoon = certifications.filter((c: any) => {
                if (!c.expiry_date) return false;
                const expDate = new Date(c.expiry_date);
                return expDate > now && expDate <= in30Days;
            });

            const expiring90 = certifications.filter((c: any) => {
                if (!c.expiry_date) return false;
                const expDate = new Date(c.expiry_date);
                return expDate > in30Days && expDate <= in90Days;
            });

            const validCerts = certifications.filter((c: any) => {
                if (!c.expiry_date) return true;
                return new Date(c.expiry_date) > now;
            });

            const missingUpload = certifications.filter((c: any) => !c.file_url).length;

            setStats({
                totalSkills: catalog.length,
                informedSkills: informedSkills.length,
                missingSkills: catalog.length - informedSkills.length,
                wantToLearnSkills: wantToLearnSkills.length,
                certifications: {
                    expiringSoon: expiringSoon.length,
                    expiring90: expiring90.length,
                    valid: validCerts.length,
                    missingUpload: missingUpload,
                },
            });
        } catch (error) {
            toast.error("Failed to load profile data");
        } finally {
            setLoading(false);
        }
    };

    const handleUpdate = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        try {
            const updated = await apiCall(`/api/profiles/${user.id}`, {
                method: "PATCH",
                body: JSON.stringify(formData),
            });
            setProfile(updated);
            toast.success("Profile updated successfully");
        } catch (error) {
            toast.error("Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    // Calculate profile completion percentage
    const calculateCompletion = () => {
        const fields = [
            formData.title,
            formData.team,
            formData.department,
            formData.country,
            formData.region,
        ];
        const filledFields = fields.filter(f => f && f.trim() !== "").length;
        return Math.round((filledFields / fields.length) * 100);
    };

    const completionPercent = calculateCompletion();
    const skillCompletionPercent = stats.totalSkills > 0
        ? Math.round((stats.informedSkills / stats.totalSkills) * 100)
        : 0;

    if (loading) {
        return (
            <div className="flex items-center justify-center h-[calc(100vh-200px)]">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="h-[calc(100vh-140px)] overflow-hidden">
            {/* Header */}
            <div className="mb-6 flex items-center justify-between bg-white rounded-xl shadow-sm p-6 border border-gray-100">
                <div className="flex items-center gap-4">
                    <Avatar className="w-16 h-16 border-2 border-blue-100">
                        <AvatarImage src={user.image} />
                        <AvatarFallback className="text-2xl bg-blue-600 text-white font-bold">
                            {user.name.charAt(0)}
                        </AvatarFallback>
                    </Avatar>
                    <div>
                        <h1 className="text-2xl font-bold text-gray-900">{user.name}</h1>
                        <div className="flex items-center gap-3 mt-1">
                            <span className="text-sm text-gray-600">{formData.title || "Platform Administrator"}</span>
                            <Badge variant="secondary" className="text-xs">{formData.department || "Engineering"}</Badge>
                            {user.role === "admin" && (
                                <Badge className="bg-blue-600 text-white text-xs">Admin</Badge>
                            )}
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <div className="text-right">
                        <div className="text-xs text-gray-500 uppercase tracking-wide mb-1">Profile</div>
                        <div className="text-3xl font-bold text-blue-600">{completionPercent}%</div>
                    </div>
                    <div className="relative w-16 h-16">
                        <svg className="transform -rotate-90 w-16 h-16">
                            <circle
                                cx="32"
                                cy="32"
                                r="28"
                                stroke="currentColor"
                                strokeWidth="6"
                                fill="transparent"
                                className="text-gray-200"
                            />
                            <circle
                                cx="32"
                                cy="32"
                                r="28"
                                stroke="currentColor"
                                strokeWidth="6"
                                fill="transparent"
                                strokeDasharray={`${2 * Math.PI * 28}`}
                                strokeDashoffset={`${2 * Math.PI * 28 * (1 - completionPercent / 100)}`}
                                className="text-orange-500 transition-all duration-1000"
                            />
                        </svg>
                    </div>
                </div>
            </div>

            {/* Three Column Layout */}
            <div className="grid grid-cols-[340px_1fr_320px] gap-6 h-[calc(100%-120px)]">
                {/* Left Column - Profile Information */}
                <Card className="border-gray-200 shadow-sm overflow-hidden flex flex-col">
                    <CardContent className="p-6 flex-1 overflow-y-auto">
                        <div className="flex items-center gap-2 mb-6">
                            <User className="w-5 h-5 text-gray-700" />
                            <h2 className="text-lg font-bold text-gray-900">Profile Information</h2>
                        </div>

                        <form onSubmit={handleUpdate} className="space-y-4">
                            <div className="space-y-2">
                                <Label htmlFor="name" className="text-xs text-gray-500 uppercase tracking-wide">Full Name</Label>
                                <Input
                                    id="name"
                                    value={user.name}
                                    disabled
                                    className="bg-gray-50"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="title" className="text-xs text-gray-500 uppercase tracking-wide">Job Title</Label>
                                <Input
                                    id="title"
                                    value={formData.title}
                                    onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                    placeholder="Platform Administrator"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="email" className="text-xs text-gray-500 uppercase tracking-wide">Email</Label>
                                <Input
                                    id="email"
                                    value={user.email}
                                    disabled
                                    className="bg-gray-50"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="department" className="text-xs text-gray-500 uppercase tracking-wide">Department</Label>
                                <Input
                                    id="department"
                                    value={formData.department}
                                    onChange={e => setFormData(prev => ({ ...prev, department: e.target.value }))}
                                    placeholder="Technology"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="team" className="text-xs text-gray-500 uppercase tracking-wide">Team</Label>
                                <Input
                                    id="team"
                                    value={formData.team}
                                    onChange={e => setFormData(prev => ({ ...prev, team: e.target.value }))}
                                    placeholder="Engineering"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="region" className="text-xs text-gray-500 uppercase tracking-wide">Region</Label>
                                <Input
                                    id="region"
                                    value={formData.region}
                                    onChange={e => setFormData(prev => ({ ...prev, region: e.target.value }))}
                                    placeholder="Enter region"
                                />
                            </div>

                            <div className="space-y-2">
                                <Label htmlFor="country" className="text-xs text-gray-500 uppercase tracking-wide">Country</Label>
                                <Input
                                    id="country"
                                    value={formData.country}
                                    onChange={e => setFormData(prev => ({ ...prev, country: e.target.value }))}
                                    placeholder="Enter country"
                                />
                            </div>

                            <Button
                                type="submit"
                                disabled={saving}
                                className="w-full bg-blue-600 hover:bg-blue-700 mt-6"
                            >
                                {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                Save Changes
                            </Button>
                        </form>
                    </CardContent>
                </Card>

                {/* Middle Column - Skills Overview & Certifications */}
                <div className="space-y-6 overflow-y-auto">
                    {/* Skills Overview */}
                    <Card className="border-gray-200 shadow-sm">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-2 mb-6">
                                <BarChart3 className="w-5 h-5 text-gray-700" />
                                <h2 className="text-lg font-bold text-gray-900">Skills Overview</h2>
                            </div>

                            <div className="grid grid-cols-3 gap-4 mb-6">
                                <div className="text-center">
                                    <BarChart3 className="w-5 h-5 text-blue-500 mx-auto mb-2" />
                                    <div className="text-4xl font-bold text-blue-500">{stats.totalSkills}</div>
                                    <div className="text-xs font-semibold text-gray-600 uppercase mt-1">Total</div>
                                </div>
                                <div className="text-center">
                                    <Target className="w-5 h-5 text-teal-500 mx-auto mb-2" />
                                    <div className="text-4xl font-bold text-teal-500">{stats.informedSkills}</div>
                                    <div className="text-xs font-semibold text-gray-600 uppercase mt-1">Done</div>
                                </div>
                                <div className="text-center">
                                    <Award className="w-5 h-5 text-orange-500 mx-auto mb-2" />
                                    <div className="text-4xl font-bold text-orange-500">{stats.missingSkills}</div>
                                    <div className="text-xs font-semibold text-gray-600 uppercase mt-1">Missing</div>
                                </div>
                            </div>

                            <div className="bg-gray-50 rounded-lg p-4">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-medium text-gray-700">Progress</span>
                                    <span className="text-sm font-bold text-blue-600">{skillCompletionPercent}%</span>
                                </div>
                                <Progress value={skillCompletionPercent} className="h-3" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Certifications */}
                    <Card className="border-gray-200 shadow-sm">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-2 mb-6">
                                <Shield className="w-5 h-5 text-gray-700" />
                                <h2 className="text-lg font-bold text-gray-900">Certifications</h2>
                            </div>

                            <div className="space-y-3">
                                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-red-500"></div>
                                        <span className="text-sm text-gray-700">Expiring (30d)</span>
                                    </div>
                                    <span className="text-lg font-bold text-gray-900">{stats.certifications.expiringSoon}</span>
                                </div>

                                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-orange-500"></div>
                                        <span className="text-sm text-gray-700">Expiring (90d)</span>
                                    </div>
                                    <span className="text-lg font-bold text-gray-900">{stats.certifications.expiring90}</span>
                                </div>

                                <div className="flex items-center justify-between py-3 border-b border-gray-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-green-500"></div>
                                        <span className="text-sm text-gray-700">Valid</span>
                                    </div>
                                    <span className="text-lg font-bold text-gray-900">{stats.certifications.valid}</span>
                                </div>

                                <div className="flex items-center justify-between py-3">
                                    <div className="flex items-center gap-3">
                                        <div className="w-2 h-2 rounded-full bg-purple-500"></div>
                                        <span className="text-sm text-gray-700">Missing upload</span>
                                    </div>
                                    <span className="text-lg font-bold text-gray-900">{stats.certifications.missingUpload}</span>
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column - Quick Actions */}
                <Card className="border-gray-200 shadow-sm overflow-hidden flex flex-col">
                    <CardContent className="p-6 flex-1 overflow-y-auto">
                        <div className="flex items-center gap-2 mb-6">
                            <Target className="w-5 h-5 text-gray-700" />
                            <h2 className="text-lg font-bold text-gray-900">Quick Actions</h2>
                        </div>

                        <div className="space-y-3">
                            {/* Complete missing skills */}
                            <button
                                onClick={() => router.push("/skills?filter=not-informed")}
                                className="w-full flex items-center justify-between p-4 bg-white border-2 border-gray-200 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all group"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-blue-100 flex items-center justify-center group-hover:bg-blue-200 transition-colors">
                                        <Target className="w-5 h-5 text-blue-600" />
                                    </div>
                                    <span className="text-sm font-semibold text-gray-900">Complete missing skills</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge className="bg-blue-600 text-white rounded-full px-3 py-1 text-sm font-bold">
                                        {stats.missingSkills}
                                    </Badge>
                                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-blue-600 transition-colors" />
                                </div>
                            </button>

                            {/* Skills to learn */}
                            <button
                                onClick={() => router.push("/skills?filter=want-to-learn")}
                                className="w-full flex items-center justify-between p-4 bg-white border-2 border-gray-200 rounded-xl hover:border-green-500 hover:bg-green-50 transition-all group"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-green-100 flex items-center justify-center group-hover:bg-green-200 transition-colors">
                                        <BookOpen className="w-5 h-5 text-green-600" />
                                    </div>
                                    <span className="text-sm font-semibold text-gray-900">Skills to learn</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge className="bg-green-600 text-white rounded-full px-3 py-1 text-sm font-bold">
                                        {stats.wantToLearnSkills}
                                    </Badge>
                                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-green-600 transition-colors" />
                                </div>
                            </button>

                            {/* Review certifications */}
                            <button
                                onClick={() => router.push("/certifications")}
                                className="w-full flex items-center justify-between p-4 bg-white border-2 border-gray-200 rounded-xl hover:border-purple-500 hover:bg-purple-50 transition-all group"
                            >
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 rounded-lg bg-purple-100 flex items-center justify-center group-hover:bg-purple-200 transition-colors">
                                        <Shield className="w-5 h-5 text-purple-600" />
                                    </div>
                                    <span className="text-sm font-semibold text-gray-900">Review certifications</span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <Badge className="bg-purple-600 text-white rounded-full px-3 py-1 text-sm font-bold">
                                        {stats.certifications.missingUpload}
                                    </Badge>
                                    <ChevronRight className="w-4 h-4 text-gray-400 group-hover:text-purple-600 transition-colors" />
                                </div>
                            </button>

                            {/* Want to Learn Info Card */}
                            <div className="mt-6 p-4 bg-blue-50 rounded-xl border border-blue-100">
                                <div className="flex items-center gap-2 mb-2">
                                    <BookOpen className="w-4 h-4 text-blue-600" />
                                    <span className="text-xs font-bold text-blue-900 uppercase tracking-wide">Want to Learn</span>
                                </div>
                                <div className="text-3xl font-bold text-blue-600 mb-1">{stats.wantToLearnSkills}</div>
                                <div className="text-xs text-blue-700">Skills on your wishlist</div>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
