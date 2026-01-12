import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
    return twMerge(clsx(inputs));
}

export function formatDate(date: string | Date): string {
    return new Date(date).toLocaleDateString("en-US", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

export function getTimeSince(date: string | Date): string {
    const now = new Date();
    const past = new Date(date);
    const diff = now.getTime() - past.getTime();
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) return "today";
    if (days === 1) return "1 day ago";
    if (days < 7) return `${days} days ago`;
    if (days < 30) return `${Math.floor(days / 7)} weeks ago`;
    if (days < 365) return `${Math.floor(days / 30)} months ago`;
    return `${Math.floor(days / 365)} years ago`;
}

// Logger utility - only logs in development
const isDevelopment = process.env.NODE_ENV === "development";

export const logger = {
    log: (...args: unknown[]) => {
        if (isDevelopment) {
            // eslint-disable-next-line no-console
            console.log(...args);
        }
    },
    warn: (...args: unknown[]) => {
        if (isDevelopment) {
            // eslint-disable-next-line no-console
            console.warn(...args);
        }
    },
    error: (...args: unknown[]) => {
        if (isDevelopment) {
            // eslint-disable-next-line no-console
            console.error(...args);
        }
    },
    info: (...args: unknown[]) => {
        if (isDevelopment) {
            // eslint-disable-next-line no-console
            console.info(...args);
        }
    },
};

// Error handling utilities
export class AppError extends Error {
    constructor(
        message: string,
        public statusCode: number = 500,
        public code?: string
    ) {
        super(message);
        this.name = "AppError";
    }
}

export function handleApiError(error: unknown): { message: string; status: number } {
    if (error instanceof AppError) {
        return {
            message: error.message,
            status: error.statusCode,
        };
    }

    if (error instanceof Error) {
        logger.error("Unexpected error:", error);
        return {
            message: error.message || "An unexpected error occurred",
            status: 500,
        };
    }

    logger.error("Unknown error:", error);
    return {
        message: "An unexpected error occurred",
        status: 500,
    };
}

// Validation utilities
export function validateEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

export function validateRequired(value: unknown, fieldName: string): void {
    if (!value) {
        throw new AppError(`${fieldName} is required`, 400);
    }
}

