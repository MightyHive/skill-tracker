"use client";

import { useState, useEffect } from "react";
import {
    Card, CardContent, CardHeader, CardTitle, CardDescription
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
    Select, SelectContent, SelectItem, SelectTrigger, SelectValue
} from "@/components/ui/select";
import {
    Avatar, AvatarFallback, AvatarImage
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
    Search, Users, Mail, Briefcase, Loader2, Star, Filter, ExternalLink
} from "lucide-react";
import { apiCall } from "@/lib/supabase";
import { toast } from "sonner";

interface FindPeopleClientProps {
    user: {
        id: string;
        role: string;
    };
}

export function FindPeopleClient({ user }: FindPeopleClientProps) {
    const [people, setPeople] = useState<any[]>([]);
    const [catalog, setCatalog] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [searching, setSearching] = useState(false);

    const [filters, setFilters] = useState({
        skillId: "all",
        proficiency: "1",
        team: "",
    });

    useEffect(() => {
        loadCatalog();
        handleSearch();
    }, []);

    const loadCatalog = async () => {
        try {
            const data = await apiCall("/api/skills/catalog");
            setCatalog(data);
        } catch (error) {
            console.error(error);
        }
    };

    const handleSearch = async () => {
        setSearching(true);
        try {
            const params = new URLSearchParams();
            if (filters.skillId !== "all") params.append("skillId", filters.skillId);
            params.append("proficiency", filters.proficiency);
            if (filters.team) params.append("team", filters.team);

            const data = await apiCall(`/api/people/search?${params.toString()}`);
            setPeople(data);
        } catch (error) {
            toast.error("Search failed");
        } finally {
            setSearching(false);
            setLoading(false);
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
        <div className="space-y-8">
            <div>
                <h1 className="text-3xl font-bold text-gray-900">Find People</h1>
                <p className="text-gray-500">Discover experts and connect with team members based on their skills.</p>
            </div>

            {/* Search Bar */}
            <Card className="border-0 shadow-sm">
                <CardContent className="pt-6">
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
                        <div className="space-y-2 md:col-span-1">
                            <label className="text-xs font-bold text-gray-400 uppercase">Skill</label>
                            <Select value={filters.skillId} onValueChange={v => setFilters(f => ({ ...f, skillId: v }))}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Select Skill" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">Any Skill</SelectItem>
                                    {catalog.map(s => (
                                        <SelectItem key={s.id} value={s.id}>{s.name}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2 md:col-span-1">
                            <label className="text-xs font-bold text-gray-400 uppercase">Min. Proficiency</label>
                            <Select value={filters.proficiency} onValueChange={v => setFilters(f => ({ ...f, proficiency: v }))}>
                                <SelectTrigger>
                                    <SelectValue placeholder="Proficiency" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="1">1+ Stars</SelectItem>
                                    <SelectItem value="2">2+ Stars</SelectItem>
                                    <SelectItem value="3">3+ Stars</SelectItem>
                                    <SelectItem value="4">4+ Stars</SelectItem>
                                    <SelectItem value="5">5 Stars</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>

                        <div className="space-y-2 md:col-span-1">
                            <label className="text-xs font-bold text-gray-400 uppercase">Team / Dept</label>
                            <Input
                                placeholder="Search team..."
                                value={filters.team}
                                onChange={e => setFilters(f => ({ ...f, team: e.target.value }))}
                            />
                        </div>

                        <Button onClick={handleSearch} disabled={searching} className="bg-blue-600 hover:bg-blue-700">
                            {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4 mr-2" />}
                            Search
                        </Button>
                    </div>
                </CardContent>
            </Card>

            {/* Results */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {people.length > 0 ? (
                    people.map(person => (
                        <Card key={person.id} className="hover:shadow-md transition-shadow border-gray-100">
                            <CardContent className="pt-6">
                                <div className="flex items-start gap-4">
                                    <Avatar className="w-12 h-12">
                                        <AvatarFallback>{person.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex-1 min-w-0">
                                        <p className="font-bold text-gray-900 truncate">{person.name}</p>
                                        <p className="text-xs text-gray-500 truncate mb-2">{person.title || "No Title"}</p>
                                        <div className="flex flex-wrap gap-1">
                                            <Badge variant="secondary" className="text-[10px]">{person.department || "Internal"}</Badge>
                                            <Badge variant="outline" className="text-[10px]">{person.team || "No Team"}</Badge>
                                        </div>
                                    </div>
                                </div>

                                <div className="mt-6 pt-4 border-t border-gray-100">
                                    <p className="text-[10px] font-bold text-gray-400 uppercase mb-2">Matched Skills</p>
                                    <div className="space-y-2">
                                        {person.user_skills.map((us: any) => (
                                            <div key={us.skill_id} className="flex items-center justify-between">
                                                <span className="text-sm text-gray-700">{us.skill_catalog.name}</span>
                                                <div className="flex items-center gap-1 text-yellow-500 text-xs font-bold">
                                                    <Star className="w-3 h-3 fill-yellow-500" />
                                                    {us.proficiency}
                                                </div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div className="mt-6 flex justify-between items-center bg-gray-50 -mx-6 -mb-6 p-4 rounded-b-lg">
                                    <a href={`mailto:${person.email}`} className="text-blue-600 hover:text-blue-800 text-sm font-medium flex items-center gap-1">
                                        <Mail className="w-4 h-4" />
                                        Connect
                                    </a>
                                    <Button variant="ghost" size="sm" className="text-gray-500 text-xs">
                                        View Profile
                                        <ExternalLink className="w-3 h-3 ml-1" />
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    ))
                ) : (
                    <div className="col-span-full text-center py-20 bg-gray-50 rounded-xl border border-dashed border-gray-200">
                        <Users className="w-10 h-10 text-gray-300 mx-auto mb-3" />
                        <p className="text-gray-500">No matching experts found.</p>
                    </div>
                )}
            </div>
        </div>
    );
}
