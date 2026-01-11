"use client";

import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
    rating: number;
    onRatingChange: (rating: number) => void;
    max?: number;
}

export function StarRating({ rating, onRatingChange, max = 5 }: StarRatingProps) {
    return (
        <div className="flex items-center gap-1">
            {Array.from({ length: max }).map((_, i) => {
                const starValue = i + 1;
                const isActive = starValue <= rating;

                return (
                    <button
                        key={i}
                        type="button"
                        onClick={() => onRatingChange(starValue)}
                        className="focus:outline-none transition-transform hover:scale-110"
                    >
                        <Star
                            className={cn(
                                "w-5 h-5",
                                isActive
                                    ? "fill-yellow-400 text-yellow-400"
                                    : "text-gray-300 hover:text-gray-400"
                            )}
                        />
                    </button>
                );
            })}
        </div>
    );
}
