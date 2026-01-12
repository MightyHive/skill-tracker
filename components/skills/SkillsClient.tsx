"use client";

import { useState, useEffect, useMemo } from "react";
import { SkillRow } from "./SkillRow";
import { Input } from "@/components/ui/input";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Filter, Loader2, Award } from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";

interface SkillsClientProps {
    user: {
        id: string;
        role: string;
    };
    initialFilter?: string;
}

export function SkillsClient({ user, initialFilter }: SkillsClientProps) {
    const [catalog, setCatalog] = useState<any[]>([]);
    const [userSkills, setUserSkills] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("all");
    const [statusFilter, setStatusFilter] = useState(initialFilter || "all");

    useEffect(() => {
        loadData();
    }, [user.id]);

    const loadData = async () => {
        setLoading(true);

        const [catalogResult, userSkillsResult] = await Promise.allSettled([
            apiCall("/api/skills/catalog"),
            apiCall(`/api/skills/user/${user.id}`)
        ]);

        if (catalogResult.status === "fulfilled") {
            setCatalog(catalogResult.value || []);
        } else {
            console.error("Failed to load catalog:", catalogResult.reason);
            toast.error("Failed to load skills catalog");
            setCatalog([]);
        }

        if (userSkillsResult.status === "fulfilled") {
            setUserSkills(userSkillsResult.value || []);
        } else {
            // If user skills cannot be loaded, still render catalog with empty assessments
            console.warn("User skills unavailable:", userSkillsResult.reason);
            setUserSkills([]);
        }

        setLoading(false);
    };

    const categories = useMemo(() => {
        const cats = new Set(catalog.map(s => s.category));
        return ["all", ...Array.from(cats).sort()];
    }, [catalog]);

    const filteredSkills = useMemo(() => {
        const filtered = catalog.filter(skill => {
            const matchesSearch = skill.name.toLowerCase().includes(search.toLowerCase()) ||
                skill.description?.toLowerCase().includes(search.toLowerCase());
            const matchesCategory = category === "all" || skill.category === category;

            const userSkill = userSkills.find(us => us.skill_id === skill.id);
            let matchesStatus = true;
            if (statusFilter === "informed") {
                matchesStatus = (userSkill?.proficiency || 0) > 0;
            } else if (statusFilter === "not-informed") {
                matchesStatus = (userSkill?.proficiency || 0) === 0;
            } else if (statusFilter === "want-to-learn") {
                matchesStatus = !!userSkill?.want_to_learn;
            } else if (statusFilter === "certified") {
                matchesStatus = !!userSkill?.has_cert;
            }

            return matchesSearch && matchesCategory && matchesStatus;
        });
        return filtered;
    }, [catalog, userSkills, search, category, statusFilter]);

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Skills Catalog</h1>
                    <p className="text-gray-500">Assess your proficiency and track your learning goals.</p>
                </div>
                <div className="flex items-center gap-2">
                    <Award className="w-8 h-8 text-blue-600" />
                    <div className="text-right">
                        <div className="text-2xl font-bold text-gray-900">
                            {userSkills.filter(s => s.proficiency > 0).length} / {catalog.length}
                        </div>
                        <div className="text-xs text-gray-500 font-medium">SKILLS INFORMED</div>
                    </div>
                </div>
            </div>

            {/* Filters Bar */}
            <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 flex flex-wrap gap-4 items-center">
                <div className="relative flex-1 min-w-[200px]">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                    <Input
                        placeholder="Search skills..."
                        className="pl-10"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className="w-[200px]">
                    <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger>
                            <SelectValue placeholder="Category" />
                        </SelectTrigger>
                        <SelectContent>
                            {categories.map(cat => (
                                <SelectItem key={cat} value={cat}>
                                    {cat === "all" ? "All Categories" : cat}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>

                <Tabs value={statusFilter} onValueChange={setStatusFilter} className="w-auto">
                    <TabsList>
                        <TabsTrigger value="all">All</TabsTrigger>
                        <TabsTrigger value="not-informed">Not Informed</TabsTrigger>
                        <TabsTrigger value="informed">Informed</TabsTrigger>
                        <TabsTrigger value="want-to-learn">Want to Learn</TabsTrigger>
                        <TabsTrigger value="certified">Certified</TabsTrigger>
                    </TabsList>
                </Tabs>
            </div>

            {/* Skills List */}
            <div className="grid grid-cols-1 gap-3">
                {filteredSkills.length > 0 ? (
                    filteredSkills.map(skill => (
                        <SkillRow
                            key={skill.id}
                            skill={skill}
                            userId={user.id}
                            initialAssessment={userSkills.find(us => us.skill_id === skill.id)}
                        />
                    ))
                ) : (
                    <div className="text-center py-20 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                        <Filter className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-500">No skills found matching your criteria.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
