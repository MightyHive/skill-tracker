"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import {
    Tooltip,
    TooltipContent,
    TooltipProvider,
    TooltipTrigger,
} from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";

interface SlackButtonProps {
    email: string;
    slackId?: string | null;
    name: string;
    className?: string;
    variant?: "default" | "destructive" | "outline" | "secondary" | "ghost" | "link";
    size?: "default" | "sm" | "lg" | "icon";
    showLabel?: boolean;
}

export function SlackButton({
    email,
    slackId,
    name,
    className,
    variant = "outline",
    size = "sm",
    showLabel = true,
}: SlackButtonProps) {
    const teamId = process.env.NEXT_PUBLIC_SLACK_TEAM_ID;

    // Deep link URI
    // If slackId is missing, fallback to email
    const slackUri = slackId
        ? `slack://user?team=${teamId}&id=${slackId}`
        : `slack://user?team=${teamId}&email=${email}`;

    // Web fallback
    const webFallback = `https://slack.com/app_redirect?team=${teamId}&channel=${slackId || email}`;

    const handleSlackClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
        // We use a small timeout to check if the protocol was handled.
        // If the browser stays on the page, we can assume the app didn't open.
        // However, standard protocol handling often just works or shows a browser dialog.
        // The user request specifically mentioned standard <a> tag.
    };

    return (
        <TooltipProvider>
            <Tooltip>
                <TooltipTrigger asChild>
                    <a
                        href={slackUri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className={cn("inline-block", className)}
                        onClick={(e) => {
                            // If the protocol fails, the browser might not do anything.
                            // We can't easily detect failure without a timeout trick,
                            // but the requirement is a standard <a> tag.
                        }}
                    >
                        <Button
                            variant={variant}
                            size={size}
                            className={cn(
                                "rounded-xl font-black text-[10px] uppercase tracking-widest transition-all shadow-lg shadow-black/5 hover:shadow-black/10 text-[#4A154B] border border-slate-100",
                                !showLabel && "px-2"
                            )}
                            asChild
                        >
                            <div className="flex items-center">
                                <svg
                                    className={cn("w-4 h-4", showLabel && "mr-2")}
                                    viewBox="0 0 122.8 122.8"
                                    role="img"
                                    aria-label="Slack icon"
                                >
                                    <path d="M25.8 77.6c0 7.1-5.8 12.9-12.9 12.9S0 84.7 0 77.6s5.8-12.9 12.9-12.9h12.9v12.9zm6.4 0c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9v32.3c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V77.6z" fill="#e01e5a" />
                                    <path d="M45.1 25.8c-7.1 0-12.9-5.8-12.9-12.9S38 0 45.1 0s12.9 5.8 12.9 12.9v12.9H45.1zm0 6.4c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H12.9C5.8 58 0 52.2 0 45.1s5.8-12.9 12.9-12.9h32.2z" fill="#36c5f0" />
                                    <path d="M97 45.1c0-7.1 5.8-12.9 12.9-12.9s12.9 5.8 12.9 12.9-5.8 12.9-12.9 12.9H97V45.1zm-6.4 0c0 7.1-5.8 12.9-12.9 12.9s-12.9-5.8-12.9-12.9V12.9C77.7 5.8 83.5 0 90.6 0s12.9 5.8 12.9 12.9v32.2z" fill="#2eb67d" />
                                    <path d="M77.7 97c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9-12.9-5.8-12.9-12.9V97h12.9zm0-6.4c-7.1 0-12.9-5.8-12.9-12.9s5.8-12.9 12.9-12.9h32.3c7.1 0 12.9 5.8 12.9 12.9s-5.8 12.9-12.9 12.9H77.7z" fill="#ecb22e" />
                                </svg>
                                {showLabel && "Slack"}
                            </div>
                        </Button>
                    </a>
                </TooltipTrigger>
                <TooltipContent side="bottom" className="rounded-xl font-bold text-xs bg-[#4A154B] text-white border-none px-4 py-2">
                    <p>Message {name} on Slack</p>
                </TooltipContent>
            </Tooltip>
        </TooltipProvider>
    );
}
