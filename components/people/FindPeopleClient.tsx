"use client";

import { useState, useEffect, useMemo } from "react";
import {
    Card, CardContent
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
    Avatar, AvatarFallback
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
    Search, Mail, Loader2, Award, Globe, Plus, X, TrendingUp, Users, Filter, Check, ChevronsUpDown, Building2, Landmark, Palmtree, Compass, MessageSquare
} from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import {
    Popover,
    PopoverContent,
    PopoverTrigger,
} from "@/components/ui/popover";
import {
    Command,
    CommandEmpty,
    CommandGroup,
    CommandInput,
    CommandItem,
    CommandList,
} from "@/components/ui/command";

interface FindPeopleClientProps {
    user: {
        id: string;
        role: string;
    };
}

interface SkillCriterion {
    id: string;
    skillId: string;
    proficiencies: string[]; // ["beginner", "intermediate", ...]
    learning: boolean;
    certified: boolean;
}

const PROFICIENCY_MAP: Record<string, string> = {
    "beginner": "Beginner",
    "intermediate": "Intermediate",
    "advanced": "Advanced",
    "expert": "Expert"
};

const PROFICIENCY_VALUES: Record<string, number> = {
    "none": 0,
    "beginner": 1,
    "intermediate": 2,
    "advanced": 3,
    "expert": 4
};

function idxToBg(code: number) {
    const bgs = [
        "bg-blue-50 text-blue-600",
        "bg-purple-50 text-purple-600",
        "bg-green-50 text-green-600",
        "bg-orange-50 text-orange-600",
        "bg-rose-50 text-rose-600",
        "bg-indigo-50 text-indigo-600"
    ];
    return bgs[code % bgs.length];
}

interface SkillCriterionItemProps {
    criterion: SkillCriterion;
    idx: number;
    catalog: any[];
    loadingCatalog: boolean;
    onUpdate: (updates: Partial<SkillCriterion>) => void;
    onRemove: () => void;
    isOpen: boolean;
    setOpen: (open: boolean) => void;
}

function SkillCriterionItem({
    criterion,
    idx,
    catalog,
    loadingCatalog,
    onUpdate,
    onRemove,
    isOpen,
    setOpen
}: SkillCriterionItemProps) {
    const selectedSkill = useMemo(() =>
        catalog.find((s) => s.id === criterion.skillId),
        [catalog, criterion.skillId]);

    const toggleProficiency = (level: string) => {
        const newProficiencies = criterion.proficiencies.includes(level)
            ? criterion.proficiencies.filter(p => p !== level)
            : [...criterion.proficiencies, level];
        onUpdate({ proficiencies: newProficiencies });
    };

    return (
        <div className="p-6 bg-[#F8FAFC] rounded-[1.5rem] border border-[#F1F5F9] relative group transition-all hover:border-blue-200">
            <div className="flex items-center justify-between mb-5">
                <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center text-[9px] font-black">{idx + 1}</span>
                    <span className="text-[10px] font-black text-[#0F172A] uppercase tracking-widest">CRITERIA #{idx + 1}</span>
                </div>
                <button
                    onClick={onRemove}
                    className="w-7 h-7 rounded-full flex items-center justify-center text-[#94A3B8] hover:bg-red-50 hover:text-red-500 transition-all opacity-0 group-hover:opacity-100"
                >
                    <X className="w-3.5 h-3.5" />
                </button>
            </div>

            <div className="space-y-6">
                <div className="space-y-2">
                    <Popover open={isOpen} onOpenChange={setOpen}>
                        <PopoverTrigger asChild>
                            <Button
                                variant="outline"
                                role="combobox"
                                className={cn(
                                    "w-full justify-between h-12 bg-white border-[#E2E8F0] rounded-xl px-4 text-xs font-medium shadow-sm transition-all hover:border-blue-300 hover:bg-white",
                                    !criterion.skillId && "text-slate-400"
                                )}
                            >
                                {selectedSkill ? selectedSkill.name : "Select a skill..."}
                                <ChevronsUpDown className="ml-2 h-3.5 w-3.5 shrink-0 opacity-50" />
                            </Button>
                        </PopoverTrigger>
                        <PopoverContent
                            className="p-0 rounded-2xl border-none shadow-2xl overflow-hidden bg-white/95 backdrop-blur-xl"
                            side="bottom"
                            align="start"
                            sideOffset={8}
                            style={{ width: 'var(--radix-popover-trigger-width)' }}
                        >
                            <Command className="rounded-2xl border-none">
                                <div className="flex items-center border-b border-slate-100 px-3">
                                    <Search className="mr-2 h-4 w-4 shrink-0 opacity-50 text-blue-600" />
                                    <CommandInput
                                        placeholder="Search skills..."
                                        className="h-11 border-none focus:ring-0 text-xs bg-transparent"
                                    />
                                </div>
                                <CommandList className="max-h-[300px] overflow-y-auto min-h-[100px]">
                                    {loadingCatalog && (
                                        <div className="flex items-center justify-center p-8">
                                            <Loader2 className="w-4 h-4 animate-spin text-blue-600 mr-2" />
                                            <span className="text-xs text-slate-500">Loading catalog...</span>
                                        </div>
                                    )}
                                    <CommandEmpty className="p-4 text-center text-xs text-slate-500">No skill found.</CommandEmpty>
                                    <CommandGroup>
                                        {catalog.map((skill) => (
                                            <CommandItem
                                                key={skill.id}
                                                value={skill.name}
                                                onSelect={() => {
                                                    console.log("Skill selected via onSelect:", skill.name);
                                                    onUpdate({ skillId: skill.id });
                                                    setOpen(false);
                                                }}
                                                onPointerDown={(e) => {
                                                    // Fallback for interaction issues
                                                    console.log("Skill selected via onPointerDown:", skill.name);
                                                    onUpdate({ skillId: skill.id });
                                                    setOpen(false);
                                                }}
                                                className="h-10 px-3 rounded-lg my-0.5 mx-1 hover:bg-blue-50 cursor-pointer text-xs font-medium flex items-center gap-2"
                                            >
                                                <Check
                                                    className={cn(
                                                        "h-3.5 w-3.5 text-blue-600",
                                                        criterion.skillId === skill.id ? "opacity-100" : "opacity-0"
                                                    )}
                                                />
                                                {skill.name}
                                            </CommandItem>
                                        ))}
                                    </CommandGroup>
                                </CommandList>
                            </Command>
                        </PopoverContent>
                    </Popover>
                </div>

                <div className="flex flex-wrap gap-2">
                    {Object.entries(PROFICIENCY_MAP).map(([level, label]) => (
                        <button
                            key={level}
                            onClick={() => toggleProficiency(level)}
                            className={cn(
                                "px-3 py-1.5 rounded-lg text-[10px] font-black transition-all border-2",
                                criterion.proficiencies.includes(level)
                                    ? "bg-blue-600 text-white border-blue-600 shadow-md shadow-blue-100"
                                    : "bg-white text-[#64748B] border-[#F1F5F9] hover:border-blue-200"
                            )}
                        >
                            {label}
                        </button>
                    ))}
                    <button
                        onClick={() => onUpdate({ certified: !criterion.certified })}
                        className={cn(
                            "px-3 py-1.5 rounded-lg text-[10px] font-black transition-all border-2 flex items-center gap-1.5",
                            criterion.certified
                                ? "bg-orange-500 text-white border-orange-500 shadow-md shadow-orange-100"
                                : "bg-white text-[#64748B] border-[#F1F5F9] hover:border-orange-200"
                        )}
                    >
                        <Award className={cn("w-3 h-3", criterion.certified ? "text-white" : "text-orange-400")} />
                        Certified
                    </button>
                </div>
            </div>
        </div>
    );
}

export function FindPeopleClient({ user }: FindPeopleClientProps) {
    const [people, setPeople] = useState<any[]>([]);
    const [catalog, setCatalog] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadingCatalog, setLoadingCatalog] = useState(true);
    const [searching, setSearching] = useState(false);

    const [criteria, setCriteria] = useState<SkillCriterion[]>([
        { id: Math.random().toString(36).substr(2, 9), skillId: "", proficiencies: [], learning: false, certified: false }
    ]);
    const [openPopoverId, setOpenPopoverId] = useState<string | null>(null);
    const [selectedRegions, setSelectedRegions] = useState<string[]>([]);

    useEffect(() => {
        loadCatalog();
        handleSearch();
    }, []);

    const loadCatalog = async () => {
        setLoadingCatalog(true);
        try {
            console.log("Loading skill catalog...");
            const data = await apiCall("/api/skills/catalog");
            console.log(`Loaded ${data?.length || 0} skills`);
            setCatalog(data || []);
        } catch (error) {
            console.error("Failed to load catalog:", error);
            toast.error("Failed to load skills list");
        } finally {
            setLoadingCatalog(false);
        }
    };

    const handleSearch = async () => {
        setSearching(true);
        try {
            const params = new URLSearchParams();
            const firstValid = criteria.find(c => c.skillId);
            if (firstValid) {
                params.append("skillId", firstValid.skillId);
                // For simplicity, we use the lowest selected proficiency as a minimum filter
                if (firstValid.proficiencies.length > 0) {
                    const minProf = Math.min(...firstValid.proficiencies.map(p => PROFICIENCY_VALUES[p]));
                    params.append("proficiency", minProf.toString());
                }
            }

            const data = await apiCall(`/api/people/search?${params.toString()}`);
            setPeople(data || []);
        } catch (error) {
            toast.error("Search failed");
        } finally {
            setSearching(false);
            setLoading(false);
        }
    };

    const addCriterion = () => {
        setCriteria([
            ...criteria,
            { id: Math.random().toString(36).substr(2, 9), skillId: "", proficiencies: [], learning: false, certified: false }
        ]);
    };

    const removeCriterion = (id: string) => {
        if (criteria.length > 1) {
            setCriteria(criteria.filter(c => c.id !== id));
        } else {
            setCriteria([{ id: Math.random().toString(36).substr(2, 9), skillId: "", proficiencies: [], learning: false, certified: false }]);
        }
    };

    const updateCriterion = (id: string, updates: Partial<SkillCriterion>) => {
        setCriteria(criteria.map(c => c.id === id ? { ...c, ...updates } : c));
    };

    // Calculate stats
    const stats = useMemo(() => {
        const certifiedCount = people.reduce((acc, p) =>
            acc + (p.user_skills?.some((us: any) => us.has_cert) ? 1 : 0), 0);

        const counts: Record<string, number> = {
            "NAMER": 0,
            "EMEA": 0,
            "LATAM": 0,
            "APAC": 0
        };
        people.forEach(p => {
            if (p.region && counts[p.region] !== undefined) {
                counts[p.region]++;
            }
        });

        return {
            total: people.length,
            certified: certifiedCount,
            regions: counts
        };
    }, [people]);

    // Filter people by selected regions
    const filteredPeople = useMemo(() => {
        if (selectedRegions.length === 0) return people;
        return people.filter(p => p.region && selectedRegions.includes(p.region));
    }, [people, selectedRegions]);

    const toggleRegion = (region: string) => {
        setSelectedRegions(prev =>
            prev.includes(region)
                ? prev.filter(r => r !== region)
                : [...prev, region]
        );
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center py-20">
                <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
        );
    }

    return (
        <div className="space-y-8 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 bg-[#F8FAFC]">
            {/* Page Title Section */}
            <div className="space-y-2">
                <h1 className="text-4xl font-black text-[#0F172A] tracking-tight">Find People</h1>
                <p className="text-[#64748B] text-lg font-medium">Discover and connect with experts across the global network.</p>
            </div>

            {/* Top Stats Cards - Reorganized into Two Sections */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
                {/* Left: Talents Found & Certified - Match Skill Criteria Width */}
                <div className="lg:col-span-4 grid grid-cols-2 gap-4">
                    {[
                        { label: "Talents Found", value: stats.total, icon: <Users className="w-5 h-5 text-blue-500" /> },
                        { label: "Certified", value: stats.certified, icon: <Award className="w-5 h-5 text-orange-400" /> },
                    ].map((stat, idx) => (
                        <Card
                            key={idx}
                            className="border-none shadow-sm rounded-2xl overflow-hidden bg-white hover:bg-slate-50 cursor-default"
                        >
                            <CardContent className="p-4 py-6">
                                <div className="flex items-center gap-4">
                                    <div className="p-2.5 rounded-xl shrink-0 bg-slate-50">
                                        {stat.icon}
                                    </div>
                                    <div className="min-w-0">
                                        <h3 className="text-xl font-black text-[#0F172A] leading-tight">{stat.value}</h3>
                                        <p className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider truncate">{stat.label}</p>
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    ))}
                </div>

                {/* Right: Regional Scorecards - Match Talent Directory Width */}
                <div className="lg:col-span-8 grid grid-cols-2 md:grid-cols-4 gap-4">
                    {[
                        { label: "NAMER", value: stats.regions["NAMER"], icon: <Building2 className="w-5 h-5 text-indigo-500" />, key: "NAMER" },
                        { label: "EMEA", value: stats.regions["EMEA"], icon: <Landmark className="w-5 h-5 text-emerald-500" />, key: "EMEA" },
                        { label: "LATAM", value: stats.regions["LATAM"], icon: <Palmtree className="w-5 h-5 text-rose-500" />, key: "LATAM" },
                        { label: "APAC", value: stats.regions["APAC"], icon: <Compass className="w-5 h-5 text-amber-500" />, key: "APAC" },
                    ].map((stat, idx) => {
                        const isSelected = stat.key && selectedRegions.includes(stat.key);

                        return (
                            <Card
                                key={idx}
                                className={cn(
                                    "border-none shadow-sm rounded-2xl overflow-hidden cursor-pointer transition-all duration-300",
                                    isSelected ? "ring-2 ring-blue-600 bg-blue-50/50" : "bg-white hover:bg-slate-50"
                                )}
                                onClick={() => stat.key && toggleRegion(stat.key)}
                            >
                                <CardContent className="p-4 py-6">
                                    <div className="flex items-center gap-4">
                                        <div className={cn(
                                            "p-2.5 rounded-xl shrink-0 transition-colors",
                                            isSelected ? "bg-blue-600/10" : "bg-slate-50"
                                        )}>
                                            {stat.icon}
                                        </div>
                                        <div className="min-w-0">
                                            <h3 className="text-xl font-black text-[#0F172A] leading-tight">{stat.value}</h3>
                                            <p className="text-[10px] font-bold text-[#94A3B8] uppercase tracking-wider truncate">{stat.label}</p>
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        );
                    })}
                </div>
            </div>

            {/* Main Layout: Sidebar (Wider) + Directory */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                {/* Left Sidebar - Skill Criteria (Wider) */}
                <div className="lg:col-span-4 space-y-6 lg:sticky lg:top-8">
                    <div className="bg-white rounded-[2.5rem] shadow-sm p-8 border border-[#E2E8F0]">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                                <div className="p-2.5 bg-blue-50 rounded-xl">
                                    <Filter className="w-5 h-5 text-blue-600" />
                                </div>
                                <div>
                                    <h2 className="text-lg font-black text-[#0F172A] uppercase tracking-tight">Skill Criteria</h2>
                                </div>
                            </div>
                            <Button
                                variant="outline"
                                size="sm"
                                className="rounded-xl border-[#E2E8F0] text-blue-600 font-bold text-[10px] h-9 px-3"
                                onClick={addCriterion}
                            >
                                <Plus className="w-3.5 h-3.5 mr-1" />
                                ADD
                            </Button>
                        </div>

                        <div className="space-y-6">
                            {criteria.map((criterion, idx) => (
                                <SkillCriterionItem
                                    key={criterion.id}
                                    criterion={criterion}
                                    idx={idx}
                                    catalog={catalog}
                                    loadingCatalog={loadingCatalog}
                                    onUpdate={(updates) => updateCriterion(criterion.id, updates)}
                                    onRemove={() => removeCriterion(criterion.id)}
                                    isOpen={openPopoverId === criterion.id}
                                    setOpen={(open) => setOpenPopoverId(open ? criterion.id : null)}
                                />
                            ))}
                        </div>

                        <Button
                            onClick={handleSearch}
                            disabled={searching}
                            className="w-full mt-10 h-14 bg-blue-600 hover:bg-blue-700 rounded-2xl font-black text-sm shadow-xl shadow-blue-100 transition-all active:scale-[0.98] group"
                        >
                            {searching ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5 mr-3 transition-transform group-hover:scale-110" />}
                            SEARCH TALENT
                        </Button>
                    </div>
                </div>

                {/* Right Side - Full Width Talent Directory */}
                <div className="lg:col-span-8 space-y-6">
                    <div className="bg-white rounded-[2.5rem] shadow-sm p-8 border border-[#E2E8F0]">
                        <div className="flex items-center justify-between mb-8">
                            <div className="flex items-center gap-4">
                                <div className="p-2.5 bg-purple-50 rounded-xl">
                                    <Users className="w-5 h-5 text-purple-600" />
                                </div>
                                <div>
                                    <h2 className="text-xl font-black text-[#0F172A] tracking-tight">Talent Directory</h2>
                                    <p className="text-xs font-medium text-[#64748B]">{filteredPeople.length} matching experts discovered</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2">
                                {selectedRegions.length > 0 && (
                                    <Button
                                        variant="ghost"
                                        size="sm"
                                        onClick={() => setSelectedRegions([])}
                                        className="text-[9px] font-black uppercase text-blue-600 hover:text-blue-700 bg-blue-50"
                                    >
                                        Clear Region Filters
                                    </Button>
                                )}
                                <div className="flex items-center gap-2 bg-[#F1F5F9] px-3 py-1.5 rounded-full">
                                    <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse" />
                                    <span className="text-[9px] font-black text-[#64748B] uppercase tracking-widest">Real-time update</span>
                                </div>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            {filteredPeople.length > 0 ? (
                                filteredPeople.map(person => (
                                    <Card key={person.id} className="border border-[#F1F5F9] shadow-none rounded-[1.5rem] overflow-hidden bg-white hover:shadow-lg hover:border-blue-100 transition-all duration-500 group relative">
                                        <CardContent className="p-5">
                                            <div className="flex items-start gap-4 mb-4">
                                                <div className={cn(
                                                    "w-10 h-10 rounded-lg flex items-center justify-center text-base font-black shadow-lg shadow-black/5 shrink-0 transition-transform group-hover:scale-105",
                                                    idxToBg(person.id.charCodeAt(0))
                                                )}>
                                                    {person.name.charAt(0)}
                                                </div>
                                                <div className="flex-1 min-w-0">
                                                    <div className="flex justify-between items-start">
                                                        <h4 className="text-base font-black text-[#0F172A] leading-tight mb-0.5 group-hover:text-blue-600 transition-colors truncate">{person.name}</h4>
                                                    </div>
                                                    <div className="flex items-center gap-2">
                                                        <p className="text-[11px] font-bold text-[#64748B] truncate leading-none">{person.title || "Talent Architect"}</p>
                                                        <span className="w-1 h-1 rounded-full bg-[#CBD5E1]" />
                                                        <div className="inline-flex items-center gap-1 text-blue-600">
                                                            <Globe className="w-3 h-3" />
                                                            <span className="text-[9px] font-black uppercase tracking-widest">{person.region || "GLOBAL"}</span>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="pt-4 border-t border-[#F1F5F9]">
                                                <div className="flex items-center gap-2 text-[#64748B] mb-4">
                                                    <Mail className="w-3.5 h-3.5" />
                                                    <span className="text-[10px] font-medium truncate">{person.email}</span>
                                                </div>
                                                <div className="grid grid-cols-2 gap-2">
                                                    <Button
                                                        size="sm"
                                                        className="rounded-xl bg-white hover:bg-slate-50 h-9 font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-black/5 hover:shadow-black/10 text-[#4A154B] border border-slate-100"
                                                        onClick={() => window.open(`https://slack.com/app_redirect?channel=${person.email}`, '_blank')}
                                                    >
                                                        <svg
                                                            className="w-4 h-4 mr-2"
                                                            viewBox="0 0 122.8 122.8"
                                                            role="img"
                                                            aria-label="Slack icon"
                                                        >
                                                            <path d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.4 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" fill="#e01e5a" />
                                                            <path d="M45.1 25.8c-7.1 0-12.9-5.8-12.9-12.9S38 0 45.1 0s12.9 5.8 12.9 12.9v12.9H45.1zm0 6.4c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58 0 52.2 0 45.1s5.8-12.9 12.9-12.9h32.2z" fill="#36c5f0" />
                                                            <path d="M97 45.1c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.1zm-6.4 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C77.7 5.8 83.5 0 90.6 0s12.9 5.8 12.9 12.9v32.2z" fill="#2eb67d" />
                                                            <path d="M77.7 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.4c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.7z" fill="#ecb22e" />
                                                        </svg>
                                                        Slack
                                                    </Button>
                                                </div>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))
                            ) : (
                                <div className="col-span-full text-center py-40 bg-white rounded-[3rem] border-2 border-dashed border-[#E2E8F0] flex flex-col items-center justify-center">
                                    <div className="w-24 h-24 bg-[#F8FAFC] rounded-full flex items-center justify-center mb-8">
                                        <Users className="w-12 h-12 text-[#CBD5E1]" />
                                    </div>
                                    <h3 className="text-2xl font-black text-[#0F172A] mb-3">No matching talent found</h3>
                                    <p className="text-[#64748B] font-medium max-w-sm mb-10">Expand your skill criteria or adjust proficiency levels to discover more experts.</p>
                                    <Button variant="outline" className="rounded-2xl border-[#E2E8F0] h-12 px-8 font-black uppercase text-xs tracking-widest" onClick={() => setCriteria([{ id: Math.random().toString(36).substr(2, 9), skillId: "", proficiencies: [], learning: false, certified: false }])}>
                                        Clear All Filters
                                    </Button>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
