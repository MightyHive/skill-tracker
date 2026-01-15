"use client";

import { useState, useEffect, useCallback } from "react";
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
    const [_, setProfile] = useState<UserProfile | null>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showEditForm, setShowEditForm] = useState(false);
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

    const loadAllData = useCallback(async () => {
        try {
            setLoading(true);

            // Load profile and stats in parallel
            const [profileData, catalog, userSkills, certifications] = await Promise.all([
                apiCall(`/api/profiles/${user.id}`),
                apiCall("/api/skills/catalog"),
                apiCall(`/api/skills/user/${user.id}`),
                apiCall(`/api/certifications/user/${user.id}`)
            ]);

            setProfile(profileData || null);
            setFormData({
                title: profileData?.title || "",
                team: profileData?.team || "",
                department: profileData?.department || "",
                country: profileData?.country || "",
                region: profileData?.region || "",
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
            console.error("Failed to load profile data:", error);
            toast.error("Failed to load profile data");
        } finally {
            setLoading(false);
        }
    }, [user.id]);

    useEffect(() => {
        loadAllData();
    }, [loadAllData]);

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
            setShowEditForm(false);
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
        <div className="h-full lg:h-[calc(100vh-140px)] overflow-y-auto lg:overflow-hidden p-4 lg:p-0">
            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-[380px_1fr] gap-6 min-h-full">
                {/* Left Column - Modern Profile Card */}
                <div className="space-y-6 overflow-y-auto">
                    {/* Profile Display Card */}
                    <Card className="border-gray-200 shadow-lg overflow-hidden">
                        {/* Gradient Header */}
                        <div className="h-32 bg-gradient-to-r from-blue-600 via-blue-500 to-purple-600"></div>

                        {/* Profile Content */}
                        <CardContent className="px-6 pb-6 -mt-16 relative">
                            {/* Avatar */}
                            <div className="flex justify-center mb-4">
                                <Avatar className="w-32 h-32 border-4 border-white shadow-xl">
                                    <AvatarImage src={user.image} />
                                    <AvatarFallback className="text-4xl bg-blue-600 text-white font-bold">
                                        {user.name.charAt(0)}
                                    </AvatarFallback>
                                </Avatar>
                            </div>

                            {/* Name and Title */}
                            <div className="text-center mb-6">
                                <h2 className="text-2xl font-bold text-gray-900 mb-1">{user.name}</h2>
                                <p className="text-sm text-gray-600">{formData.title || "Professional"}</p>
                            </div>

                            {/* Divider */}
                            <div className="border-t border-gray-200 mb-6"></div>

                            {/* Profile Information */}
                            <div className="space-y-4">
                                {/* Email */}
                                <div className="flex items-center gap-3">
                                    <Mail className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                    <span className="text-sm text-gray-700 break-all">{user.email}</span>
                                </div>

                                {/* Department */}
                                <div className="flex items-center gap-3">
                                    <Briefcase className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                    <span className="text-sm text-gray-700">{formData.department || "N/A"}</span>
                                </div>

                                {/* Team */}
                                <div className="flex items-center gap-3">
                                    <Users className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                    <span className="text-sm text-gray-700">{formData.team || "No Team Assigned"}</span>
                                </div>

                                {/* Location */}
                                <div className="flex items-center gap-3">
                                    <MapPin className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                    <span className="text-sm text-gray-700">
                                        {formData.country ? `${formData.country} (${formData.region || "EMEA"})` : "N/A"}
                                    </span>
                                </div>

                                {/* Role Badge */}
                                {user.role === "admin" && (
                                    <div className="flex items-center gap-3">
                                        <User className="w-5 h-5 text-blue-500 flex-shrink-0" />
                                        <Badge className="bg-blue-600 text-white">Admin</Badge>
                                    </div>
                                )}
                            </div>

                            {/* Edit Profile Button */}
                            <Button
                                onClick={() => setShowEditForm(!showEditForm)}
                                variant="outline"
                                className="w-full mt-6 border-blue-300 text-blue-600 hover:bg-blue-50"
                            >
                                {showEditForm ? "Cancel" : "Edit Profile"}
                            </Button>
                        </CardContent>
                    </Card>

                    {/* Edit Form Card (Collapsible) */}
                    {showEditForm && (
                        <Card className="border-gray-200 shadow-sm">
                            <CardContent className="p-6">
                                <h3 className="text-lg font-bold text-gray-900 mb-4">Edit Profile Information</h3>
                                <form onSubmit={handleUpdate} className="space-y-4">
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
                                            placeholder="EMEA"
                                        />
                                    </div>

                                    <div className="space-y-2">
                                        <Label htmlFor="country" className="text-xs text-gray-500 uppercase tracking-wide">Country</Label>
                                        <Input
                                            id="country"
                                            value={formData.country}
                                            onChange={e => setFormData(prev => ({ ...prev, country: e.target.value }))}
                                            placeholder="France"
                                        />
                                    </div>

                                    <Button
                                        type="submit"
                                        disabled={saving}
                                        className="w-full bg-blue-600 hover:bg-blue-700 mt-4"
                                    >
                                        {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                        Save Changes
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>
                    )}

                    {/* Profile Completion Card */}
                    <Card className="border-gray-200 shadow-sm">
                        <CardContent className="p-6">
                            <div className="flex items-center justify-between mb-3">
                                <h3 className="text-sm font-semibold text-gray-700">Profile Completion</h3>
                                <span className="text-2xl font-bold text-blue-600">{completionPercent}%</span>
                            </div>
                            <Progress value={completionPercent} className="h-3" />
                            <p className="text-xs text-gray-500 mt-2">
                                Complete your profile to improve visibility
                            </p>
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column - Skills Overview & Certifications */}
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

                            <div className="bg-gray-50 rounded-lg p-4 mb-4">
                                <div className="flex items-center justify-between mb-2">
                                    <span className="text-sm font-medium text-gray-700">Progress</span>
                                    <span className="text-sm font-bold text-blue-600">{skillCompletionPercent}%</span>
                                </div>
                                <Progress value={skillCompletionPercent} className="h-3" />
                            </div>

                            {/* Complete Missing Skills Action */}
                            {stats.missingSkills > 0 && (
                                <button
                                    onClick={() => router.push("/skills?filter=not-informed")}
                                    className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-blue-100 border-2 border-blue-200 rounded-xl hover:border-blue-500 hover:shadow-md transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-blue-500 flex items-center justify-center group-hover:bg-blue-600 transition-colors">
                                            <Target className="w-5 h-5 text-white" />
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
                            )}
                        </CardContent>
                    </Card>

                    {/* Certifications */}
                    <Card className="border-gray-200 shadow-sm">
                        <CardContent className="p-6">
                            <div className="flex items-center gap-2 mb-6">
                                <Shield className="w-5 h-5 text-gray-700" />
                                <h2 className="text-lg font-bold text-gray-900">Certifications</h2>
                            </div>

                            <div className="space-y-3 mb-4">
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

                            {/* Review Certifications Action */}
                            {stats.certifications.missingUpload > 0 && (
                                <button
                                    onClick={() => router.push("/certifications")}
                                    className="w-full flex items-center justify-between p-4 bg-gradient-to-r from-purple-50 to-purple-100 border-2 border-purple-200 rounded-xl hover:border-purple-500 hover:shadow-md transition-all group"
                                >
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 rounded-lg bg-purple-500 flex items-center justify-center group-hover:bg-purple-600 transition-colors">
                                            <Shield className="w-5 h-5 text-white" />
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
                            )}
                        </CardContent>
                    </Card>

                    {/* Want to Learn Card */}
                    {stats.wantToLearnSkills > 0 && (
                        <Card className="border-blue-200 shadow-sm bg-gradient-to-br from-blue-50 to-blue-100">
                            <CardContent className="p-6">
                                <div className="flex items-center gap-2 mb-3">
                                    <BookOpen className="w-5 h-5 text-blue-600" />
                                    <h3 className="text-sm font-bold text-blue-900 uppercase tracking-wide">Want to Learn</h3>
                                </div>
                                <div className="text-4xl font-bold text-blue-600 mb-2">{stats.wantToLearnSkills}</div>
                                <p className="text-sm text-blue-700 mb-4">Skills on your learning wishlist</p>
                                <Button
                                    onClick={() => router.push("/skills?filter=want-to-learn")}
                                    variant="outline"
                                    className="w-full border-blue-300 text-blue-700 hover:bg-blue-200"
                                >
                                    View Skills
                                    <ChevronRight className="w-4 h-4 ml-2" />
                                </Button>
                            </CardContent>
                        </Card>
                    )}
                </div>
            </div>
        </div>
    );
}
