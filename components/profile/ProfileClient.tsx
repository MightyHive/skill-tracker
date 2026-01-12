"use client";

import { useState, useEffect } from "react";
import {
    Card, CardContent, CardHeader, CardTitle, CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
    Avatar, AvatarFallback, AvatarImage
} from "@/components/ui/avatar";
import {
    User, Mail, Briefcase, Users, Phone, Loader2, Save, MapPin
} from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";

interface ProfileClientProps {
    user: {
        id: string;
        name: string;
        email: string;
        image?: string;
        role: string;
    };
}

export function ProfileClient({ user }: ProfileClientProps) {
    const [profile, setProfile] = useState<any>(null);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [formData, setFormData] = useState({
        title: "",
        team: "",
        department: "",
        country: "",
        region: "",
    });

    useEffect(() => {
        loadProfile();
    }, [user.id]);

    const loadProfile = async () => {
        try {
            setLoading(true);
            const data = await apiCall(`/api/profiles/${user.id}`);
            setProfile(data);
            setFormData({
                title: data.title || "",
                team: data.team || "",
                department: data.department || "",
                country: data.country || "",
                region: data.region || "",
            });
        } catch (error) {
            toast.error("Failed to load profile");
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

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="max-w-4xl mx-auto space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Your Profile</h1>
                <p className="text-gray-500">Manage your professional information and preferences.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {/* Profile Card */}
                <Card className="md:col-span-1 border-0 shadow-lg bg-white overflow-hidden">
                    <div className="h-24 bg-gradient-to-r from-blue-600 to-indigo-600"></div>
                    <CardContent className="pt-0 relative flex flex-col items-center">
                        <Avatar className="w-24 h-24 border-4 border-white absolute -top-12">
                            <AvatarImage src={user.image} />
                            <AvatarFallback className="text-2xl">{user.name.charAt(0)}</AvatarFallback>
                        </Avatar>
                        <div className="mt-16 text-center w-full">
                            <h2 className="text-xl font-bold text-gray-900">{user.name}</h2>
                            <p className="text-sm text-gray-500 mb-4">{profile?.title || "Professional"}</p>

                            <div className="space-y-3 pt-6 border-t border-gray-100 w-full text-left">
                                <div className="flex items-center gap-3 text-sm text-gray-600">
                                    <Mail className="w-4 h-4 text-blue-500" />
                                    <span>{user.email}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-gray-600">
                                    <Briefcase className="w-4 h-4 text-blue-500" />
                                    <span>{profile?.department || "N/A"}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-gray-600">
                                    <Users className="w-4 h-4 text-blue-500" />
                                    <span>{profile?.team || "No Team Assigned"}</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-gray-600">
                                    <MapPin className="w-4 h-4 text-blue-500" />
                                    <span>{profile?.country || "No Country"} ({profile?.region || "No Region"})</span>
                                </div>
                                <div className="flex items-center gap-3 text-sm text-gray-600 capitalize">
                                    <User className="w-4 h-4 text-blue-500" />
                                    <span>{user.role.replace("_", " ")}</span>
                                </div>
                            </div>
                        </div>
                    </CardContent>
                </Card>

                {/* Edit Form */}
                <Card className="md:col-span-2 border-0 shadow-sm border-gray-100">
                    <CardHeader>
                        <CardTitle>Professional Details</CardTitle>
                        <CardDescription>Update your job title, team, and biography.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleUpdate} className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="title">Job Title</Label>
                                    <Input
                                        id="title"
                                        value={formData.title}
                                        onChange={e => setFormData(prev => ({ ...prev, title: e.target.value }))}
                                        placeholder="e.g. Senior Software Engineer"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="country">Country</Label>
                                    <Input
                                        id="country"
                                        value={formData.country}
                                        onChange={e => setFormData(prev => ({ ...prev, country: e.target.value }))}
                                        placeholder="e.g. France"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="region">Region</Label>
                                    <Input
                                        id="region"
                                        value={formData.region}
                                        onChange={e => setFormData(prev => ({ ...prev, region: e.target.value }))}
                                        placeholder="e.g. EMEA"
                                    />
                                </div>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <div className="space-y-2">
                                    <Label htmlFor="department">Department</Label>
                                    <Input
                                        id="department"
                                        value={formData.department}
                                        onChange={e => setFormData(prev => ({ ...prev, department: e.target.value }))}
                                        placeholder="e.g. Engineering"
                                    />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="team">Team</Label>
                                    <Input
                                        id="team"
                                        value={formData.team}
                                        onChange={e => setFormData(prev => ({ ...prev, team: e.target.value }))}
                                        placeholder="e.g. Frontend Core"
                                    />
                                </div>
                            </div>


                            <div className="pt-4">
                                <Button
                                    type="submit"
                                    disabled={saving}
                                    className="bg-blue-600 hover:bg-blue-700 w-full md:w-auto"
                                >
                                    {saving ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Save className="w-4 h-4 mr-2" />}
                                    Save Changes
                                </Button>
                            </div>
                        </form>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
