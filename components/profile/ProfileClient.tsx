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
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
    Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter
} from "@/components/ui/dialog";
import {
    User, Mail, Briefcase, Users, MapPin, Loader2, Save,
    BarChart3, Target, Award, ChevronRight, BookOpen, Shield,
    Hash, UserCheck, Pencil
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
    const [open, setOpen] = useState(false);
    const [managers, setManagers] = useState<Array<{ id: string; name: string }>>([]);
    const [formData, setFormData] = useState<ProfileFormData>({
        title: "",
        team: "",
        department: "",
        country: "",
        region: "",
        employee_id: "",
        manager_id: "",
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
            const [profileData, catalog, userSkills, certifications, managersList] = await Promise.all([
                apiCall(`/api/profiles/${user.id}`),
                apiCall("/api/skills/catalog"),
                apiCall(`/api/skills/user/${user.id}`),
                apiCall(`/api/certifications/user/${user.id}`),
                apiCall("/api/profiles/managers")
            ]);

            setProfile(profileData || null);
            setManagers(managersList || []);
            setFormData({
                title: profileData?.title || "",
                team: profileData?.team || "",
                department: profileData?.department || "",
                country: profileData?.country || "",
                region: profileData?.region || "",
                employee_id: profileData?.employee_id || "",
                manager_id: profileData?.manager_id || "",
            });

            // Include proficiency = 0 (explicit "None") as informed
            const informedSkills = userSkills.filter((s: any) => s.proficiency != null && s.proficiency >= 0);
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
            setOpen(false);
        } catch (error) {
            toast.error("Failed to update profile");
        } finally {
            setSaving(false);
        }
    };

    const calculateCompletion = () => {
        const fields = [
            formData.title,
            formData.team,
            formData.department,
            formData.country,
            formData.region,
            formData.employee_id,
            formData.manager_id,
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
                <Loader2 className="w-8 h-8 text-[#2563EB] animate-spin" />
            </div>
        );
    }

    return (
        /* Rigid Root Container: Perfectly sized to fit viewport minus Nav */
        <div className="h-full lg:h-[calc(100vh-175px)] overflow-hidden bg-[#F8FAFC]/50 -mt-10 pt-4 px-4 sm:px-6 lg:px-8">
            <div className="max-w-7xl mx-auto h-full grid grid-cols-1 lg:grid-cols-[400px_1fr] gap-6">

                {/* Left Column: Fixed Flex structure */}
                <div className="flex flex-col h-full space-y-4">
                    {/* Upper Profile Info: Theme-aligned light Card */}
                    <Card className="border-none shadow-xl shadow-blue-900/5 bg-white rounded-3xl overflow-hidden flex-shrink-0">
                        <div className="h-24 bg-gradient-to-r from-[#2563EB] to-[#1D4ED8]"></div>
                        <CardContent className="px-8 pb-6 -mt-12 relative text-center">
                            <div className="flex justify-center mb-4">
                                <Avatar className="w-24 h-24 border-4 border-white shadow-xl shadow-blue-900/20">
                                    <AvatarImage src={user.image} />
                                    <AvatarFallback className="text-3xl bg-[#2563EB] text-white font-black">{user.name.charAt(0)}</AvatarFallback>
                                </Avatar>
                            </div>

                            <div className="mb-6">
                                <h1 className="text-3xl font-black text-[#0F172A] leading-tight tracking-tight">{user.name}</h1>
                                <p className="text-xs font-bold text-[#64748B] uppercase tracking-[0.2em] mt-1">{formData.title || "Talent Monk"}</p>
                            </div>

                            {/* Info Rows - Theme Aligned Minimalist */}
                            <div className="space-y-2.5">
                                {/* Email & Location */}
                                <div className="space-y-1.5">
                                    <div className="flex items-center gap-2.5 p-2 bg-[#F1F5F9] rounded-2xl border border-transparent transition-colors hover:bg-[#E2E8F0]">
                                        <Mail className="w-4 h-4 text-[#2563EB]" />
                                        <span className="text-[12px] font-bold text-[#0F172A] truncate">{user.email}</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 p-2 bg-[#F1F5F9] rounded-2xl border border-transparent transition-colors hover:bg-[#E2E8F0]">
                                        <MapPin className="w-4 h-4 text-[#2563EB]" />
                                        <span className="text-[12px] font-bold text-[#0F172A]">{formData.country ? `${formData.country} (${formData.region})` : "Location Not Set"}</span>
                                    </div>
                                </div>

                                {/* Department & Team */}
                                <div className="grid grid-cols-2 gap-1.5">
                                    <div className="flex items-center gap-2.5 p-2 bg-blue-50/50 rounded-2xl border border-blue-100/50">
                                        <Briefcase className="w-4 h-4 text-[#2563EB]" />
                                        <span className="text-[11px] font-black text-[#0F172A] truncate uppercase tracking-tight">{formData.department || "No Dept"}</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 p-2 bg-blue-50/50 rounded-2xl border border-blue-100/50">
                                        <Users className="w-4 h-4 text-[#2563EB]" />
                                        <span className="text-[11px] font-black text-[#0F172A] truncate uppercase tracking-tight">{formData.team || "No Team"}</span>
                                    </div>
                                </div>

                                {/* ID & Manager */}
                                <div className="grid grid-cols-2 gap-1.5">
                                    <div className="flex items-center gap-2.5 p-2 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0]">
                                        <Hash className="w-4 h-4 text-[#64748B]" />
                                        <span className="text-[12px] font-black text-[#0F172A] uppercase">#{formData.employee_id || "ID-TBD"}</span>
                                    </div>
                                    <div className="flex items-center gap-2.5 p-2 bg-[#F8FAFC] rounded-2xl border border-[#E2E8F0] overflow-hidden">
                                        <UserCheck className="w-4 h-4 text-[#64748B]" />
                                        <span className="text-[11px] font-bold text-[#0F172A] truncate">{profile?.manager?.name || profile?.manager_name || "No Manager"}</span>
                                    </div>
                                </div>
                            </div>

                            <Dialog open={open} onOpenChange={setOpen}>
                                <DialogTrigger asChild>
                                    <Button
                                        className="w-full mt-6 h-12 rounded-2xl text-[13px] font-black uppercase tracking-widest transition-all duration-300 bg-[#2563EB] hover:bg-[#1D4ED8] text-white hover:scale-[1.02] shadow-lg shadow-blue-100"
                                    >
                                        Update Profile
                                    </Button>
                                </DialogTrigger>
                                <DialogContent className="max-w-4xl rounded-[2rem] p-10 border-none shadow-2xl bg-white">
                                    <div className="mb-10 flex items-center justify-between">
                                        <div>
                                            <DialogTitle className="text-2xl font-black text-[#0F172A] tracking-tight mb-1">Update Profile Information</DialogTitle>
                                            <p className="text-xs font-bold text-[#64748B] uppercase tracking-widest">Global Monks Directory</p>
                                        </div>
                                        <div className="w-12 h-12 bg-blue-50 rounded-2xl flex items-center justify-center">
                                            <User className="w-6 h-6 text-[#2563EB]" />
                                        </div>
                                    </div>

                                    <div className="grid grid-cols-2 gap-x-12 gap-y-8">
                                        {/* Row 1: Read-only Personal Info */}
                                        <div className="space-y-1.5 opacity-50">
                                            <Label className="text-[10px] uppercase font-black text-[#64748B] tracking-widest ml-1">Full Name</Label>
                                            <Input className="h-11 rounded-xl bg-[#F8FAFC] border-none text-[13px] font-bold" value={user.name} disabled />
                                        </div>
                                        <div className="space-y-1.5 opacity-50">
                                            <Label className="text-[10px] uppercase font-black text-[#64748B] tracking-widest ml-1">Email Address</Label>
                                            <Input className="h-11 rounded-xl bg-[#F8FAFC] border-none text-[13px] font-bold" value={user.email} disabled />
                                        </div>

                                        {/* Row 2: Read-only Professional Info */}
                                        <div className="space-y-1.5 opacity-50">
                                            <Label className="text-[10px] uppercase font-black text-[#64748B] tracking-widest ml-1">Current Role</Label>
                                            <Input className="h-11 rounded-xl bg-[#F8FAFC] border-none text-[13px] font-bold" value={formData.title} disabled />
                                        </div>
                                        <div className="space-y-1.5 opacity-50">
                                            <Label className="text-[10px] uppercase font-black text-[#64748B] tracking-widest ml-1">Employee ID</Label>
                                            <Input className="h-11 rounded-xl bg-[#F8FAFC] border-none text-[13px] font-bold" value={formData.employee_id} disabled />
                                        </div>

                                        {/* Divider */}
                                        <div className="col-span-2 border-t border-[#F1F5F9] my-2"></div>

                                        {/* Row 3: Location (Editable) */}
                                        <div className="space-y-1.5 group">
                                            <div className="flex items-center gap-2 ml-1">
                                                <Pencil className="w-3.5 h-3.5 text-[#2563EB]" />
                                                <Label className="text-[10px] uppercase font-black text-[#64748B] tracking-widest leading-none">Country</Label>
                                            </div>
                                            <Input className="h-11 rounded-xl bg-[#F1F5F9] border-none focus:bg-white focus:ring-4 focus:ring-blue-50 text-[13px] font-bold transition-all" value={formData.country} onChange={e => setFormData(p => ({ ...p, country: e.target.value }))} />
                                        </div>
                                        <div className="space-y-1.5 group">
                                            <div className="flex items-center gap-2 ml-1">
                                                <Pencil className="w-3.5 h-3.5 text-[#2563EB]" />
                                                <Label className="text-[10px] uppercase font-black text-[#64748B] tracking-widest leading-none">Region</Label>
                                            </div>
                                            <Input className="h-11 rounded-xl bg-[#F1F5F9] border-none focus:bg-white focus:ring-4 focus:ring-blue-50 text-[13px] font-bold transition-all" value={formData.region} onChange={e => setFormData(p => ({ ...p, region: e.target.value }))} />
                                        </div>

                                        {/* Row 4: Organizational (Editable) */}
                                        <div className="space-y-1.5 group">
                                            <div className="flex items-center gap-2 ml-1">
                                                <Pencil className="w-3.5 h-3.5 text-[#2563EB]" />
                                                <Label className="text-[10px] uppercase font-black text-[#64748B] tracking-widest leading-none">Department</Label>
                                            </div>
                                            <Input className="h-11 rounded-xl bg-[#F1F5F9] border-none focus:bg-white focus:ring-4 focus:ring-blue-50 text-[13px] font-bold transition-all" value={formData.department} onChange={e => setFormData(p => ({ ...p, department: e.target.value }))} />
                                        </div>
                                        <div className="space-y-1.5 group">
                                            <div className="flex items-center gap-2 ml-1">
                                                <Pencil className="w-3.5 h-3.5 text-[#2563EB]" />
                                                <Label className="text-[10px] uppercase font-black text-[#64748B] tracking-widest leading-none">Team</Label>
                                            </div>
                                            <Input className="h-11 rounded-xl bg-[#F1F5F9] border-none focus:bg-white focus:ring-4 focus:ring-blue-50 text-[13px] font-bold transition-all" value={formData.team} onChange={e => setFormData(p => ({ ...p, team: e.target.value }))} />
                                        </div>

                                        {/* Row 5: Manager (Editable) */}
                                        <div className="space-y-1.5 group col-span-2">
                                            <div className="flex items-center gap-2 ml-1">
                                                <Pencil className="w-3.5 h-3.5 text-[#2563EB]" />
                                                <Label className="text-[10px] uppercase font-black text-[#64748B] tracking-widest leading-none">Direct Manager</Label>
                                            </div>
                                            <Select
                                                value={formData.manager_id || ""}
                                                onValueChange={val => setFormData(p => ({ ...p, manager_id: val }))}
                                            >
                                                <SelectTrigger className="!h-11 rounded-xl bg-[#F1F5F9] border-none focus:bg-white focus:ring-4 focus:ring-blue-50 text-[13px] font-bold px-4 transition-all">
                                                    <SelectValue placeholder="Select a manager" />
                                                </SelectTrigger>
                                                <SelectContent className="rounded-xl border-none shadow-2xl">
                                                    {managers.map(m => (
                                                        <SelectItem key={m.id} value={m.id} className="text-[13px] font-bold py-2.5 rounded-lg">
                                                            {m.name}
                                                        </SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                    </div>

                                    <div className="mt-12 flex gap-4">
                                        <Button onClick={handleUpdate} disabled={saving} className="flex-1 bg-[#2563EB] hover:bg-[#1D4ED8] h-12 rounded-2xl text-[13px] font-black uppercase tracking-widest shadow-lg shadow-blue-100 transition-all">
                                            {saving ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Save className="w-4 h-4 mr-2" />}
                                            Commit Changes
                                        </Button>
                                        <Button
                                            variant="ghost"
                                            onClick={() => setOpen(false)}
                                            className="px-8 h-12 rounded-2xl text-[11px] font-black uppercase tracking-widest text-[#64748B] hover:bg-[#F1F5F9] transition-all"
                                        >
                                            Discard
                                        </Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </CardContent>
                    </Card>

                    {/* Profile Completion: Theme Aligned Light Card */}
                    <Card className="border-none bg-white shadow-lg shadow-blue-900/5 rounded-3xl mt-auto">
                        <CardContent className="p-5">
                            <div className="flex items-center justify-between mb-2">
                                <div className="flex items-center gap-2">
                                    <BarChart3 className="w-5 h-5 text-[#2563EB]" />
                                    <span className="text-[11px] font-black uppercase text-[#64748B] tracking-widest">Profile Completion</span>
                                </div>
                                <span className="text-xl font-black text-[#2563EB]">{completionPercent}%</span>
                            </div>
                            <Progress value={completionPercent} className="h-2.5 bg-[#F1F5F9]" indicatorClassName="bg-[#2563EB]" />
                        </CardContent>
                    </Card>
                </div>

                {/* Right Column: Balanced stats and items */}
                <div className="flex flex-col h-full space-y-6">

                    {/* Upper: Skills Monitoring Center - Theme Aligned Light-ish or Soft-Dark */}
                    <Card className="border-none shadow-2xl shadow-blue-900/10 bg-[#0F172A] text-white rounded-[2.5rem] overflow-hidden flex-shrink-0">
                        <CardContent className="p-8">
                            <div className="flex items-center gap-3 mb-8 opacity-90">
                                <div className="w-10 h-10 bg-blue-600/20 rounded-2xl flex items-center justify-center border border-blue-500/20">
                                    <Award className="w-6 h-6 text-blue-400" />
                                </div>
                                <h2 className="text-sm font-black uppercase tracking-[0.25em]">Skills Monitoring Center</h2>
                            </div>

                            <div className="grid grid-cols-3 gap-12 mb-10">
                                <div className="space-y-1 text-center">
                                    <div className="text-5xl font-black text-white leading-none tracking-tighter">{stats.totalSkills}</div>
                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Total Skills</div>
                                </div>
                                <div className="space-y-1 border-x border-white/5 px-8 text-center">
                                    <div className="text-5xl font-black text-blue-400 leading-none tracking-tighter">{stats.informedSkills}</div>
                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Informed</div>
                                </div>
                                <div className="space-y-1 text-center">
                                    <div className="text-5xl font-black text-orange-400 leading-none tracking-tighter">{stats.missingSkills}</div>
                                    <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Pending</div>
                                </div>
                            </div>

                            <div className="space-y-4">
                                <div className="flex items-center justify-between">
                                    <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">Overall Proficiency</span>
                                    <span className="text-sm font-black text-blue-400">{skillCompletionPercent}%</span>
                                </div>
                                <Progress value={skillCompletionPercent} className="h-4 bg-white/5 rounded-full" indicatorClassName="bg-blue-600" />
                            </div>
                        </CardContent>
                    </Card>

                    {/* Middle: Assessment CTA - Standard Theme Button */}
                    <button
                        onClick={() => router.push("/skills?filter=not-informed")}
                        className="w-full h-20 bg-white border-none text-[#0F172A] shadow-xl shadow-blue-900/5 hover:shadow-2xl hover:shadow-blue-900/10 hover:scale-[1.01] transition-all group flex items-center justify-between px-8 rounded-[2rem]"
                    >
                        <div className="flex items-center gap-5">
                            <div className="w-12 h-12 bg-blue-50 text-[#2563EB] rounded-[1rem] flex items-center justify-center group-hover:bg-[#2563EB] group-hover:text-white transition-all shadow-inner">
                                <Target className="w-6 h-6" />
                            </div>
                            <div className="text-left">
                                <p className="text-[15px] font-black leading-tight tracking-tight">Complete Assessment</p>
                                <p className="text-[11px] text-[#64748B] font-bold uppercase tracking-wider mt-0.5">You have {stats.missingSkills} skills to go</p>
                            </div>
                        </div>
                        <div className="w-10 h-10 rounded-full bg-blue-50/50 flex items-center justify-center group-hover:bg-[#2563EB] group-hover:text-white transition-all">
                            <ChevronRight className="w-6 h-6" />
                        </div>
                    </button>

                    {/* Bottom Section: Certs & Learning (Pinned) */}
                    <div className="mt-auto space-y-4 pb-4">
                        {/* Certifications Card: Minimalist white */}
                        <Card className="border-none bg-white shadow-xl shadow-blue-900/5 rounded-[2rem] overflow-hidden">
                            <div className="px-6 py-4 border-b border-[#F1F5F9] flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <Shield className="w-5 h-5 text-[#2563EB]" />
                                    <h3 className="text-xs font-black uppercase tracking-widest text-[#0F172A]">Certifications</h3>
                                </div>
                                <button
                                    onClick={() => router.push("/certifications")}
                                    className="text-[10px] font-black text-[#2563EB] hover:text-[#1D4ED8] uppercase tracking-widest bg-blue-50 px-4 py-1.5 rounded-xl transition-all"
                                >
                                    Browse all
                                </button>
                            </div>
                            <div className="grid grid-cols-4 px-2 py-4">
                                {[
                                    { val: stats.certifications.expiringSoon, label: "30 Days", color: "text-red-500" },
                                    { val: stats.certifications.expiring90, label: "90 Days", color: "text-orange-500" },
                                    { val: stats.certifications.valid, label: "Active", color: "text-green-500" },
                                    { val: stats.certifications.missingUpload, label: "Updates", color: "text-blue-600" }
                                ].map((stat, i) => (
                                    <div key={stat.label} className={`flex flex-col items-center justify-center py-2 ${i < 3 ? 'border-r border-[#F1F5F9]' : ''}`}>
                                        <div className={`text-2xl font-black ${stat.color} leading-none mb-1.5`}>{stat.val}</div>
                                        <div className="text-[9px] font-black text-[#64748B] uppercase tracking-tighter">{stat.label}</div>
                                    </div>
                                ))}
                            </div>
                        </Card>

                        {/* Learning Wishlist Action: Bold Theme Color */}
                        <button
                            onClick={() => router.push("/skills?filter=want-to-learn")}
                            className="w-full h-16 bg-[#2563EB] text-white shadow-2xl shadow-blue-600/30 hover:shadow-blue-600/40 hover:scale-[1.01] transition-all group rounded-2xl flex items-center justify-between px-8 border-none"
                        >
                            <div className="flex items-center gap-4">
                                <div className="w-10 h-10 bg-white/20 rounded-xl flex items-center justify-center group-hover:rotate-12 transition-transform">
                                    <BookOpen className="w-5 h-5 text-white" />
                                </div>
                                <div className="text-left">
                                    <p className="text-[12px] font-black uppercase tracking-widest leading-none mb-1">Growth Roadmap</p>
                                    <p className="text-[11px] text-blue-100/90 font-bold">{stats.wantToLearnSkills} Priority skills identified</p>
                                </div>
                            </div>
                            <ChevronRight className="w-6 h-6 text-white/50 group-hover:text-white transition-colors" />
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}
