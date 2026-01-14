"use client";

import { useState, useEffect, useMemo } from "react";
import { SkillCatalog, SkillUsageStats, User } from "@/types";
import { SkillManagementRow } from "./SkillManagementRow";
import { CreateSkillDialog } from "./CreateSkillDialog";
import { EditSkillDialog } from "./EditSkillDialog";
import { DeleteConfirmDialog } from "./DeleteConfirmDialog";
import { Input } from "@/components/ui/input";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Search, Plus, Loader2, Award, AlertTriangle, Filter } from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";
import { logger } from "@/lib/utils";

interface SkillManagementClientProps {
    user: User;
}

export function SkillManagementClient({ user }: SkillManagementClientProps) {
    const [catalog, setCatalog] = useState<SkillCatalog[]>([]);
    const [usageStats, setUsageStats] = useState<Record<string, SkillUsageStats>>({});
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [category, setCategory] = useState("all");
    const [showUnusedOnly, setShowUnusedOnly] = useState(false);

    // Dialog states
    const [createDialogOpen, setCreateDialogOpen] = useState(false);
    const [editDialogOpen, setEditDialogOpen] = useState(false);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [selectedSkill, setSelectedSkill] = useState<SkillCatalog | null>(null);

    useEffect(() => {
        loadData();
    }, []);

    const loadData = async () => {
        setLoading(true);

        const [catalogResult, statsResult] = await Promise.allSettled([
            apiCall("/api/skills/catalog"),
            apiCall("/api/admin/skills/stats")
        ]);

        if (catalogResult.status === "fulfilled") {
            setCatalog(catalogResult.value || []);
        } else {
            logger.error("Failed to load catalog:", catalogResult.reason);
            toast.error("Failed to load skills catalog");
            setCatalog([]);
        }

        if (statsResult.status === "fulfilled") {
            setUsageStats(statsResult.value || {});
        } else {
            logger.error("Failed to load stats:", statsResult.reason);
            toast.error("Failed to load usage statistics");
            setUsageStats({});
        }

        setLoading(false);
    };

    const categories = useMemo(() => {
        const cats = new Set(catalog.map(s => s.category));
        return Array.from(cats).sort();
    }, [catalog]);

    const filteredSkills = useMemo(() => {
        return catalog.filter(skill => {
            const matchesSearch = skill.name.toLowerCase().includes(search.toLowerCase()) ||
                skill.description?.toLowerCase().includes(search.toLowerCase());
            const matchesCategory = category === "all" || skill.category === category;

            let matchesUnusedFilter = true;
            if (showUnusedOnly) {
                const stats = usageStats[skill.id];
                matchesUnusedFilter = !stats || (stats.usersWithExperience === 0 && stats.usersWantingToLearn === 0);
            }

            return matchesSearch && matchesCategory && matchesUnusedFilter;
        });
    }, [catalog, usageStats, search, category, showUnusedOnly]);

    const unusedCount = useMemo(() => {
        return catalog.filter(skill => {
            const stats = usageStats[skill.id];
            return !stats || (stats.usersWithExperience === 0 && stats.usersWantingToLearn === 0);
        }).length;
    }, [catalog, usageStats]);

    const handleEdit = (skill: SkillCatalog) => {
        setSelectedSkill(skill);
        setEditDialogOpen(true);
    };

    const handleDelete = (skill: SkillCatalog) => {
        setSelectedSkill(skill);
        setDeleteDialogOpen(true);
    };

    const handleToggleActive = async (skillId: string, isActive: boolean) => {
        try {
            const response = await fetch(`/api/admin/skills/${skillId}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ is_active: isActive }),
            });

            if (!response.ok) {
                throw new Error("Failed to update skill status");
            }

            toast.success(isActive ? "Skill activated" : "Skill paused");
            loadData();
        } catch (error) {
            toast.error("Failed to update skill status");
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
        <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            {/* Header Section */}
            <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6">
                <div className="space-y-2">
                    <h1 className="text-4xl font-black text-[#0F172A] tracking-tight">Skill Management</h1>
                    <p className="text-[#64748B] text-lg font-medium">
                        Manage your organization's skill catalog
                    </p>
                </div>

                <Button
                    onClick={() => setCreateDialogOpen(true)}
                    className="bg-blue-600 hover:bg-blue-700 h-12 px-6"
                >
                    <Plus className="w-5 h-5 mr-2" />
                    Create New Skill
                </Button>
            </div>

            {/* Filters Section */}
            <div className="flex flex-col sm:flex-row gap-5">
                <div className="relative flex-grow group">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                    <Input
                        placeholder="Search for skills, technologies, or keywords..."
                        className="pl-12 h-14 bg-white rounded-2xl border-gray-200 focus:ring-4 focus:ring-blue-50/50 focus:border-blue-400 text-base transition-all"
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
                            <SelectItem value="all" className="rounded-xl py-3 cursor-pointer">
                                All Categories
                            </SelectItem>
                            {categories.map(cat => (
                                <SelectItem key={cat} value={cat} className="rounded-xl py-3 cursor-pointer">
                                    {cat}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
            </div>

            {/* Unused Skills Toggle */}
            <div className="flex items-center justify-between p-4 bg-white rounded-2xl border-2 border-gray-100">
                <div className="flex items-center gap-3">
                    <AlertTriangle className={`w-5 h-5 ${showUnusedOnly ? 'text-red-500' : 'text-gray-400'}`} />
                    <div>
                        <Label htmlFor="unused-toggle" className="text-sm font-bold text-gray-900 cursor-pointer">
                            Show unused skills only
                        </Label>
                        <p className="text-xs text-gray-500">
                            Skills with no users having experience or interest
                        </p>
                    </div>
                </div>
                <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-600">
                        {unusedCount} unused
                    </span>
                    <Switch
                        id="unused-toggle"
                        checked={showUnusedOnly}
                        onCheckedChange={setShowUnusedOnly}
                    />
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
                        }, {} as Record<string, SkillCatalog[]>);

                        return (
                            <Accordion type="multiple" defaultValue={Object.keys(groupedSkills)} className="space-y-6">
                                {Object.entries(groupedSkills).map(([cat, skills]) => {
                                    const unusedInCategory = skills.filter(s => {
                                        const stats = usageStats[s.id];
                                        return !stats || (stats.usersWithExperience === 0 && stats.usersWantingToLearn === 0);
                                    }).length;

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
                                                                    {skills.length} skills
                                                                </span>
                                                                {unusedInCategory > 0 && (
                                                                    <span className="bg-red-100 text-red-600 text-[10px] font-black px-2.5 py-1 rounded-lg uppercase tracking-wider flex items-center gap-1">
                                                                        <AlertTriangle className="w-3 h-3" />
                                                                        {unusedInCategory} unused
                                                                    </span>
                                                                )}
                                                            </div>
                                                        </div>
                                                    </div>
                                                </div>
                                            </AccordionTrigger>
                                            <AccordionContent className="px-6 pb-6 pt-2">
                                                <div className="space-y-3">
                                                    {skills.map(skill => (
                                                        <SkillManagementRow
                                                            key={skill.id}
                                                            skill={skill}
                                                            usageStats={usageStats[skill.id] || null}
                                                            onEdit={handleEdit}
                                                            onToggleActive={handleToggleActive}
                                                            onDelete={handleDelete}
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
                    <div className="text-center py-32 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-200 flex flex-col items-center justify-center">
                        <div className="w-20 h-20 bg-white rounded-full flex items-center justify-center shadow-lg mb-6">
                            <Filter className="w-10 h-10 text-gray-300" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-2">No skills found</h3>
                        <p className="text-gray-500 max-w-sm">
                            We couldn't find any skills matching your search criteria. Try adjusting your filters.
                        </p>
                    </div>
                )}
            </div>

            {/* Dialogs */}
            <CreateSkillDialog
                open={createDialogOpen}
                onOpenChange={setCreateDialogOpen}
                categories={categories}
                onSuccess={loadData}
            />

            <EditSkillDialog
                open={editDialogOpen}
                onOpenChange={setEditDialogOpen}
                skill={selectedSkill}
                categories={categories}
                onSuccess={loadData}
            />

            <DeleteConfirmDialog
                open={deleteDialogOpen}
                onOpenChange={setDeleteDialogOpen}
                skill={selectedSkill}
                affectedUsers={selectedSkill ? (usageStats[selectedSkill.id]?.totalUsers || 0) : 0}
                onSuccess={loadData}
            />
        </div>
    );
}
