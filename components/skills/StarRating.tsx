"use client";

import { Star, Ban } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
    rating: number | null | undefined;
    onRatingChange: (rating: number) => void;
    max?: number;
}

export function StarRating({ rating, onRatingChange, max = 5 }: StarRatingProps) {
    return (
        <div className="flex items-center gap-1.5">
            {/* None / Reset Icon */}
            <button
                type="button"
                onClick={() => onRatingChange(0)}
                className="focus:outline-none transition-all hover:scale-125 active:scale-95"
            >
                <Ban
                    className={cn(
                        "w-5 h-5 transition-colors",
                        rating === 0 || rating === null || rating === undefined
                            ? "text-red-500"
                            : "text-gray-200 hover:text-red-200"
                    )}
                />
            </button>

            {/* Stars */}
            {Array.from({ length: max - 1 }).map((_, i) => {
                const starValue = i + 1;
                const isActive = typeof rating === 'number' && starValue <= rating;

                return (
                    <button
                        key={i}
                        type="button"
                        onClick={() => onRatingChange(starValue)}
                        className="focus:outline-none transition-all hover:scale-125 active:scale-95"
                    >
                        <Star
                            className={cn(
                                "w-6 h-6 transition-colors",
                                isActive
                                    ? "fill-yellow-400 text-yellow-500"
                                    : "text-gray-200 hover:text-yellow-200"
                            )}
                        />
                    </button>
                );
            })}
        </div>
    );
}
