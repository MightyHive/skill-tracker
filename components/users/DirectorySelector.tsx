"use client";

import * as React from "react";
import { X, Search, Loader2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
    Command,
    CommandGroup,
    CommandItem,
    CommandList,
} from "@/components/ui/command";
import { Command as CommandPrimitive } from "cmdk";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import debounce from "lodash.debounce";

interface DirectoryUser {
    id: string;
    name: string;
    email: string;
    image?: string;
}

interface DirectorySelectorProps {
    onSelectionChange: (users: DirectoryUser[]) => void;
    existingEmails: string[];
}

export function DirectorySelector({ onSelectionChange, existingEmails }: DirectorySelectorProps) {
    const inputRef = React.useRef<HTMLInputElement>(null);
    const [open, setOpen] = React.useState(false);
    const [selected, setSelected] = React.useState<DirectoryUser[]>([]);
    const [inputValue, setInputValue] = React.useState("");
    const [suggestions, setSuggestions] = React.useState<DirectoryUser[]>([]);
    const [loading, setLoading] = React.useState(false);

    const handleUnselect = React.useCallback((user: DirectoryUser) => {
        setSelected((prev) => {
            const next = prev.filter((s) => s.id !== user.id);
            onSelectionChange(next);
            return next;
        });
    }, [onSelectionChange]);

    const handleKeyDown = React.useCallback(
        (e: React.KeyboardEvent<HTMLDivElement>) => {
            const input = inputRef.current;
            if (input) {
                if (e.key === "Delete" || e.key === "Backspace") {
                    if (input.value === "") {
                        setSelected((prev) => {
                            const newSelected = [...prev];
                            newSelected.pop();
                            onSelectionChange(newSelected);
                            return newSelected;
                        });
                    }
                }
                if (e.key === "Escape") {
                    input.blur();
                }
            }
        },
        [onSelectionChange]
    );

    const fetchSuggestions = React.useMemo(
        () =>
            debounce(async (query: string) => {
                if (query.length < 2) {
                    setSuggestions([]);
                    return;
                }
                setLoading(true);
                try {
                    const response = await fetch(`/api/admin/directory/search?q=${encodeURIComponent(query)}`);
                    if (response.ok) {
                        const data = await response.json();
                        // Filter out already selected users and existing accounts
                        const filtered = data.filter((u: DirectoryUser) =>
                            !selected.some(s => s.email === u.email) &&
                            !existingEmails.includes(u.email)
                        );
                        setSuggestions(filtered);
                    }
                } catch (error) {
                    console.error("Failed to fetch suggestions", error);
                } finally {
                    setLoading(false);
                }
            }, 300),
        [selected, existingEmails]
    );

    React.useEffect(() => {
        fetchSuggestions(inputValue);
    }, [inputValue, fetchSuggestions]);

    const selectableUsers = suggestions.filter(
        (user) => !selected.some((s) => s.id === user.id)
    );

    return (
        <Command
            onKeyDown={handleKeyDown}
            className="overflow-visible bg-transparent"
        >
            <div className="group border border-input px-3 py-2 text-sm ring-offset-background rounded-md focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2 bg-white">
                <div className="flex flex-wrap gap-1">
                    {selected.map((user) => (
                        <Badge key={user.id} variant="secondary" className="pl-1 pr-1 py-0.5 gap-1.5 h-7">
                            <Avatar className="h-5 w-5 rounded-full">
                                <AvatarImage src={user.image} />
                                <AvatarFallback className="text-[8px]">{user.name.charAt(0)}</AvatarFallback>
                            </Avatar>
                            <span className="max-w-[150px] truncate">{user.name}</span>
                            <button
                                className="ml-1 ring-offset-background rounded-full outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        handleUnselect(user);
                                    }
                                }}
                                onMouseDown={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                }}
                                onClick={() => handleUnselect(user)}
                            >
                                <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                            </button>
                        </Badge>
                    ))}
                    <CommandPrimitive.Input
                        ref={inputRef}
                        value={inputValue}
                        onValueChange={setInputValue}
                        onBlur={() => setOpen(false)}
                        onFocus={() => setOpen(true)}
                        placeholder="Search colleagues..."
                        className="ml-2 bg-transparent outline-none placeholder:text-muted-foreground flex-1 min-w-[120px]"
                    />
                    {loading && <Loader2 className="h-4 w-4 animate-spin self-center opacity-50" />}
                </div>
            </div>
            <div className="relative mt-2">
                {open && selectableUsers.length > 0 && (
                    <div className="absolute top-0 z-10 w-full rounded-md border bg-popover text-popover-foreground shadow-md outline-none animate-in">
                        <CommandGroup className="h-full overflow-auto max-h-[300px]">
                            {selectableUsers.map((user) => (
                                <CommandItem
                                    key={user.id}
                                    onMouseDown={(e) => {
                                        e.preventDefault();
                                        e.stopPropagation();
                                    }}
                                    onSelect={() => {
                                        setInputValue("");
                                        setSelected((prev) => {
                                            const next = [...prev, user];
                                            onSelectionChange(next);
                                            return next;
                                        });
                                        setSuggestions([]);
                                    }}
                                    className="cursor-pointer flex items-center gap-3 p-2"
                                >
                                    <Avatar className="h-8 w-8">
                                        <AvatarImage src={user.image} />
                                        <AvatarFallback>{user.name.charAt(0)}</AvatarFallback>
                                    </Avatar>
                                    <div className="flex flex-col">
                                        <span className="font-medium">{user.name}</span>
                                        <span className="text-xs text-muted-foreground">{user.email}</span>
                                    </div>
                                </CommandItem>
                            ))}
                        </CommandGroup>
                    </div>
                )}
                {open && inputValue.length >= 2 && !loading && selectableUsers.length === 0 && (
                    <div className="absolute top-0 z-10 w-full rounded-md border bg-white p-4 text-center text-sm text-gray-500 shadow-md">
                        No matches found in directory.
                    </div>
                )}
            </div>
        </Command>
    );
}
