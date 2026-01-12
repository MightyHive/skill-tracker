"use client";

import { useState, useEffect, useMemo } from "react";
import { SkillRow } from "./SkillRow";
import { Input } from "@/components/ui/input";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Search, Filter, Loader2, Award, ChevronDown, ChevronRight, Ribbon, Ban, Star } from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Progress } from "@/components/ui/progress";
import { SkillCatalog, UserSkill, User } from "@/types";
import { logger } from "@/lib/utils";

interface SkillsClientProps {
    user: User;
    initialFilter?: string;
}

export function SkillsClient({ user, initialFilter }: SkillsClientProps) {
    const [catalog, setCatalog] = useState<SkillCatalog[]>([]);
    const [userSkills, setUserSkills] = useState<UserSkill[]>([]);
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
            logger.error("Failed to load catalog:", catalogResult.reason);
            toast.error("Failed to load skills catalog");
            setCatalog([]);
        }

        if (userSkillsResult.status === "fulfilled") {
            setUserSkills(userSkillsResult.value || []);
        } else {
            // If user skills cannot be loaded, still render catalog with empty assessments
            logger.warn("User skills unavailable:", userSkillsResult.reason);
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
                matchesStatus = userSkill?.proficiency !== undefined && userSkill?.proficiency !== null;
            } else if (statusFilter === "not-informed") {
                matchesStatus = userSkill?.proficiency === undefined || userSkill?.proficiency === null;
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
        <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Minimalist Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-12 pt-4">
                <div className="space-y-8">
                    <div className="space-y-2">
                        <h1 className="text-4xl font-black text-[#0F172A] tracking-tight">Your Skills</h1>
                        <p className="text-[#64748B] text-lg font-medium">Update and manage your skills portfolio</p>
                    </div>

                    {/* Status Toggles - Row Layout */}
                    <div className="flex items-center gap-3">
                        {(["all", "not-informed", "informed"] as const).map((status) => (
                            <button
                                key={status}
                                onClick={() => setStatusFilter(status)}
                                className={`px-6 py-2.5 rounded-2xl text-sm font-bold transition-all duration-200 ${statusFilter === status
                                    ? "bg-[#2563EB] text-white shadow-lg shadow-blue-100"
                                    : "bg-[#F1F5F9] text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]"
                                    }`}
                            >
                                {status === "all" ? "All" : status === "not-informed" ? "Not Informed" : "Informed"}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Legend - Transparent Layout */}
                <div className="min-w-[400px]">
                    <div className="space-y-2.5">
                        {[
                            { icon: <Ban className="w-5 h-5 text-red-500" />, label: "None", desc: "No experience" },
                            { icon: <Star className="w-6 h-6 fill-yellow-400 text-yellow-500" />, label: "Beginner", desc: "Basic understanding" },
                            { icon: <div className="flex gap-0.5"><Star className="w-4 h-4 fill-yellow-400 text-yellow-500" /><Star className="w-4 h-4 fill-yellow-400 text-yellow-500" /></div>, label: "Intermediate", desc: "Works independently" },
                            { icon: <div className="flex gap-0.5"><Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-500" /><Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-500" /><Star className="w-3.5 h-3.5 fill-yellow-400 text-yellow-500" /></div>, label: "Advanced", desc: "Complex scenarios" },
                            { icon: <div className="flex gap-0.5"><Star className="w-3 h-3 fill-yellow-400 text-yellow-500" /><Star className="w-3 h-3 fill-yellow-400 text-yellow-500" /><Star className="w-3 h-3 fill-yellow-400 text-yellow-500" /><Star className="w-3 h-3 fill-yellow-400 text-yellow-500" /></div>, label: "Expert", desc: "Industry expert" },
                        ].map((item, idx) => (
                            <div key={idx} className="flex items-center gap-5">
                                <div className="w-12 flex justify-center transition-all">
                                    {item.icon}
                                </div>
                                <div className="flex items-baseline gap-1.5 text-[15px]">
                                    <span className="font-bold text-[#0F172A] whitespace-nowrap">{item.label}:</span>
                                    <span className="text-[#64748B]">{item.desc}</span>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>

            {/* Application Filters - Search & Category */}
            <div className="flex flex-col sm:flex-row gap-5">
                <div className="relative flex-grow group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    <Input
                        placeholder="Search for skills, technologies, or keywords..."
                        className="pl-12 h-14 bg-white rounded-2xl border-gray-200 focus:ring-4 focus:ring-blue-50/50 focus:border-blue-400 text-base md:text-base transition-all"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>

                <div className="w-full sm:w-[320px]">
                    <Select value={category} onValueChange={setCategory}>
                        <SelectTrigger className="!h-14 bg-white rounded-2xl border-gray-200 focus:ring-4 focus:ring-blue-50/50 focus:border-blue-400 text-base font-medium transition-all px-6">
                            <SelectValue placeholder="All Categories" />
                        </SelectTrigger>
                        <SelectContent className="rounded-2xl border-gray-200">
                            {categories.map(cat => (
                                <SelectItem key={cat} value={cat} className="rounded-xl py-3 cursor-pointer">
                                    {cat === "all" ? "All Categories" : cat}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Skills List - Grouped by Category */}
            <div className="space-y-6">
                {filteredSkills.length > 0 ? (
                    (() => {
                        const groupedSkills = filteredSkills.reduce((acc, skill) => {
                            if (!acc[skill.category]) {
                                acc[skill.category] = [];
                            }
                            acc[skill.category].push(skill);
                            return acc;
                        }, {} as Record<string, any[]>);

                        return (
                            <Accordion type="multiple" defaultValue={Object.keys(groupedSkills)} className="space-y-6">
                                {Object.entries(groupedSkills).map(([cat, skills]) => {
                                    const assessedCount = (skills as any[]).filter(s => {
                                        const us = userSkills.find(us => us.skill_id === s.id);
                                        return us?.proficiency !== undefined && us?.proficiency !== null;
                                    }).length;
                                    const progress = Math.round((assessedCount / (skills as any[]).length) * 100);

                                    return (
                                        <AccordionItem
                                            key={cat}
                                            value={cat}
                                            className="border-none bg-[#F8FAFC] rounded-3xl overflow-hidden shadow-sm hover:shadow-md transition-all duration-300"
                                        >
                                            <AccordionTrigger className="px-8 py-6 hover:no-underline group">
                                                <div className="flex items-center justify-between w-full pr-4 text-left">
                                                    <div className="flex items-center gap-4">
                                                        <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-blue-600 shadow-sm border border-blue-50">
                                                            <Award className="w-6 h-6" />
                                                        </div>
                                                        <div className="text-left">
                                                            <div className="flex items-center gap-3">
                                                                <h2 className="text-2xl font-black text-[#0F172A] leading-none">{cat}</h2>
                                                                <span className="bg-[#E2E8F0] text-[#64748B] text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider">
                                                                    {(skills as any[]).length} skills
                                                                </span>
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="hidden md:flex items-center gap-8 min-w-[300px]">
                                                        <div className="flex-1 space-y-2">
                                                            <div className="flex justify-between text-[11px] font-bold text-[#64748B] uppercase tracking-wider">
                                                                <span>Progress</span>
                                                                <span>{progress}%</span>
                                                            </div>
                                                            <Progress value={progress} className="h-2.5 bg-white border border-[#E2E8F0]" />
                                                        </div>
                                                    </div>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="px-6 pb-6 pt-2">
                                                <div className="space-y-3">
                                                    {(skills as any[]).map(skill => (
                                                        <SkillRow
                                                            key={skill.id}
                                                            skill={skill}
                                                            userId={user.id}
                                                            initialAssessment={userSkills.find(us => us.skill_id === skill.id)}
                                                        />
                                                    ))}
                                                </div>
                                            </AccordionContent>
                                        </AccordionItem>
                                    );
                                })}
                            </Accordion>
                        );
                    })()
                ) : (
                    <div className="text-center py-32 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center transition-all hover:bg-gray-50">
                        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg mb-6">
                            <Filter className="w-10 h-10 text-gray-300" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">No skills found</h3>
                        <p className="text-gray-500 max-w-sm">We couldn't find any skills matching your search criteria. Try adjusting your filters.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
