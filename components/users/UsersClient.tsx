"use client";

import { useState, useEffect, useMemo } from "react";
import {
    Card, CardContent, CardHeader, CardTitle, CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
    Search, Filter, RefreshCcw, UserPlus, MoreVertical,
    Shield, UserCheck, Users as UsersIcon, Mail, Building2,
    Crown, UserCog, Loader2, ArrowUpDown
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { toast } from "sonner";

interface Profile {
    id: string;
    email: string;
    name: string;
    image: string | null;
    role: "user" | "manager" | "admin";
    title: string | null;
    team: string | null;
    department: string | null;
    profile_completeness: number;
    created_at: string;
}

interface UsersClientProps {
    currentUser: {
        id: string;
        role: string;
    };
}

export function UsersClient({ currentUser }: UsersClientProps) {
    const [users, setUsers] = useState<Profile[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [teamFilter, setTeamFilter] = useState("all");
    const [roleFilter, setRoleFilter] = useState("all");
    const [updatingIds, setUpdatingIds] = useState<Set<string>>(new Set());

    const fetchUsers = async () => {
        setLoading(true);
        try {
            const response = await fetch("/api/admin/users");
            if (!response.ok) throw new Error("Failed to fetch users");
            const data = await response.json();
            setUsers(data);
        } catch (error) {
            toast.error("Failed to load users");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchUsers();
    }, []);

    const teams = useMemo(() => {
        const uniqueTeams = Array.from(new Set(users.map(u => u.team).filter(Boolean)));
        return ["all", ...uniqueTeams as string[]];
    }, [users]);

    const stats = useMemo(() => {
        return {
            total: users.length,
            admins: users.filter(u => u.role === "admin").length,
            managers: users.filter(u => u.role === "manager").length,
            teamMembers: users.filter(u => u.role === "user").length
        };
    }, [users]);

    const filteredUsers = useMemo(() => {
        return users.filter(user => {
            const matchesSearch =
                user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                user.email.toLowerCase().includes(searchQuery.toLowerCase());
            const matchesTeam = teamFilter === "all" || user.team === teamFilter;
            const matchesRole = roleFilter === "all" || user.role === roleFilter;
            return matchesSearch && matchesTeam && matchesRole;
        });
    }, [users, searchQuery, teamFilter, roleFilter]);

    const updateUser = async (userId: string, updates: Partial<Profile>) => {
        setUpdatingIds(prev => new Set(prev).add(userId));
        try {
            const response = await fetch(`/api/admin/users/${userId}`, {
                method: "PATCH",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updates),
            });

            if (!response.ok) throw new Error("Update failed");

            const updatedUser = await response.json();
            setUsers(prev => prev.map(u => u.id === userId ? updatedUser : u));
            toast.success("User updated successfully");
        } catch (error) {
            toast.error("Failed to update user");
            console.error(error);
        } finally {
            setUpdatingIds(prev => {
                const next = new Set(prev);
                next.delete(userId);
                return next;
            });
        }
    };

    const handleRoleToggle = (userId: string, currentRole: string, targetRole: "admin" | "manager") => {
        let nextRole: "admin" | "manager" | "user" = currentRole as any;

        if (targetRole === "admin") {
            nextRole = currentRole === "admin" ? "user" : "admin";
        } else if (targetRole === "manager") {
            nextRole = currentRole === "manager" ? "user" : "manager";
        }

        updateUser(userId, { role: nextRole });
    };

    return (
        <div className="space-y-8">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 tracking-tight">User Management</h1>
                    <p className="text-gray-500 mt-1 text-lg">Manage user roles, teams, and permissions</p>
                </div>
            </div>

            {/* Quick Stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card className="border-0 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center">
                                <UsersIcon className="w-6 h-6 text-blue-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Total Users</p>
                                <p className="text-2xl font-bold text-gray-900">{stats.total}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-0 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-red-50 flex items-center justify-center">
                                <Crown className="w-6 h-6 text-red-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Admins</p>
                                <p className="text-2xl font-bold text-gray-900">{stats.admins}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-0 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-indigo-50 flex items-center justify-center">
                                <Shield className="w-6 h-6 text-indigo-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Managers</p>
                                <p className="text-2xl font-bold text-gray-900">{stats.managers}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
                <Card className="border-0 shadow-sm bg-white hover:shadow-md transition-shadow duration-200">
                    <CardContent className="pt-6">
                        <div className="flex items-center gap-4">
                            <div className="w-12 h-12 rounded-xl bg-green-50 flex items-center justify-center">
                                <UserCheck className="w-6 h-6 text-green-600" />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">Team Members</p>
                                <p className="text-2xl font-bold text-gray-900">{stats.teamMembers}</p>
                            </div>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Filters and Controls */}
            <Card className="border-0 shadow-sm bg-white overflow-visible">
                <CardContent className="p-6">
                    <div className="flex flex-col gap-6">
                        <div className="relative group">
                            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
                            <Input
                                placeholder="Search by name or email..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className="pl-11 h-12 bg-gray-50/50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-blue-500/20 rounded-xl transition-all"
                            />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-4">
                            <div className="flex flex-wrap items-center gap-4">
                                <div className="flex items-center gap-2">
                                    <Filter className="w-4 h-4 text-gray-400" />
                                    <Select value={teamFilter} onValueChange={setTeamFilter}>
                                        <SelectTrigger className="w-[180px] h-10 rounded-lg">
                                            <SelectValue placeholder="All Teams" />
                                        </SelectTrigger>
                                        <SelectContent>
                                            <SelectItem value="all">All Teams</SelectItem>
                                            {teams.filter(t => t !== "all").map(team => (
                                                <SelectItem key={team} value={team}>{team}</SelectItem>
                                            ))}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <Select value={roleFilter} onValueChange={setRoleFilter}>
                                    <SelectTrigger className="w-[180px] h-10 rounded-lg">
                                        <SelectValue placeholder="All Roles" />
                                    </SelectTrigger>
                                    <SelectContent>
                                        <SelectItem value="all">All Roles</SelectItem>
                                        <SelectItem value="user">User</SelectItem>
                                        <SelectItem value="manager">Manager</SelectItem>
                                        <SelectItem value="admin">Admin</SelectItem>
                                    </SelectContent>
                                </Select>
                            </div>
                            <div className="flex items-center gap-3">
                                <span className="text-sm font-medium text-gray-500">
                                    Showing <span className="text-gray-900 font-bold">{filteredUsers.length}</span> of {users.length} users
                                </span>
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={fetchUsers}
                                    disabled={loading}
                                    className="h-10 px-4 rounded-lg hover:bg-gray-50"
                                >
                                    {loading ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <RefreshCcw className="h-4 w-4 mr-2" />}
                                    Refresh
                                </Button>
                            </div>
                        </div>
                    </div>
                </CardContent>
            </Card>

            {/* Users Table */}
            <Card className="border-0 shadow-sm bg-white overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50/50 border-b border-gray-100">
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">User</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Team</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Manager</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Admin</th>
                                <th className="px-6 py-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Profile</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50">
                            {loading ? (
                                Array.from({ length: 5 }).map((_, i) => (
                                    <tr key={i} className="animate-pulse">
                                        <td className="px-6 py-6" colSpan={5}>
                                            <div className="h-4 bg-gray-100 rounded w-3/4"></div>
                                        </td>
                                    </tr>
                                ))
                            ) : filteredUsers.length === 0 ? (
                                <tr>
                                    <td colSpan={5} className="px-6 py-12 text-center text-gray-500">
                                        No users found matching your search.
                                    </td>
                                </tr>
                            ) : (
                                filteredUsers.map((user) => (
                                    <tr key={user.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="px-6 py-5">
                                            <div className="flex items-center gap-4">
                                                <Avatar className="h-11 w-11 rounded-lg border-2 border-white shadow-sm">
                                                    <AvatarImage src={user.image || ""} />
                                                    <AvatarFallback className="bg-blue-600 text-white rounded-lg font-bold text-sm">
                                                        {user.name.split(" ").map(n => n[0]).join("").substring(0, 2).toUpperCase()}
                                                    </AvatarFallback>
                                                </Avatar>
                                                <div className="flex flex-col">
                                                    <span className="text-base font-bold text-gray-900 leading-tight">{user.name}</span>
                                                    <div className="flex items-center gap-1.5 text-sm text-gray-500 mt-0.5">
                                                        <Mail className="w-3 h-3" />
                                                        <span>{user.email}</span>
                                                    </div>
                                                    {user.title && (
                                                        <span className="text-xs text-gray-400 mt-0.5">{user.title}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <Select
                                                defaultValue={user.team || "None"}
                                                onValueChange={(val) => updateUser(user.id, { team: val })}
                                                disabled={updatingIds.has(user.id)}
                                            >
                                                <SelectTrigger className="w-[180px] bg-transparent border-gray-100 group-hover:border-gray-200 transition-colors h-9">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent>
                                                    <SelectItem value="None">No Team</SelectItem>
                                                    {teams.filter(t => t !== "all").map(t => (
                                                        <SelectItem key={t} value={t}>{t}</SelectItem>
                                                    ))}
                                                    <SelectItem value="Engineering">Engineering</SelectItem>
                                                    <SelectItem value="Sales">Sales</SelectItem>
                                                    <SelectItem value="Marketing">Marketing</SelectItem>
                                                    <SelectItem value="Data Science">Data Science</SelectItem>
                                                    <SelectItem value="Management">Management</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex justify-center">
                                                <Switch
                                                    checked={user.role === "manager"}
                                                    onCheckedChange={() => handleRoleToggle(user.id, user.role, "manager")}
                                                    disabled={updatingIds.has(user.id)}
                                                    className="data-[state=checked]:bg-blue-600 data-[state=unchecked]:bg-gray-200"
                                                />
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex justify-center">
                                                <Switch
                                                    checked={user.role === "admin"}
                                                    onCheckedChange={() => handleRoleToggle(user.id, user.role, "admin")}
                                                    disabled={updatingIds.has(user.id) || user.id === currentUser.id}
                                                    className="data-[state=checked]:bg-red-600 data-[state=unchecked]:bg-gray-200"
                                                />
                                            </div>
                                        </td>
                                        <td className="px-6 py-5">
                                            <div className="flex items-center gap-3 w-32">
                                                <Progress value={user.profile_completeness} className="h-2 w-full bg-gray-100" />
                                                <span className="text-xs font-bold text-gray-500 whitespace-nowrap">{user.profile_completeness}%</span>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </Card>
        </div>
    );
}

