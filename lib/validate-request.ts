import { NextResponse } from "next/server";
import { ZodError, type ZodSchema } from "zod";

/**
 * Validates request body against a Zod schema
 * Returns validated data or null if validation fails with a 400 response
 */
export async function validateRequest<T>(
    request: Request,
    schema: ZodSchema<T>
): Promise<{ data: T; error: null } | { data: null; error: NextResponse }> {
    try {
        const body = await request.json();
        const data = schema.parse(body);
        return { data, error: null };
    } catch (error) {
        if (error instanceof ZodError) {
            const formattedErrors = error.errors.map((err) => ({
                path: err.path.join("."),
                message: err.message,
            }));

            return {
                data: null,
                error: NextResponse.json(
                    {
                        error: "Validation failed",
                        details: formattedErrors,
                    },
                    { status: 400 }
                ),
            };
        }

        // Handle non-JSON or malformed request body
        return {
            data: null,
            error: NextResponse.json(
                { error: "Invalid request body" },
                { status: 400 }
            ),
        };
    }
}

/**
 * Validates query parameters against a Zod schema
 */
export function validateQueryParams<T>(
    searchParams: URLSearchParams,
    schema: ZodSchema<T>
): { data: T; error: null } | { data: null; error: NextResponse } {
    try {
        const params = Object.fromEntries(searchParams.entries());
        const data = schema.parse(params);
        return { data, error: null };
    } catch (error) {
        if (error instanceof ZodError) {
            const formattedErrors = error.errors.map((err) => ({
                path: err.path.join("."),
                message: err.message,
            }));

            return {
                data: null,
                error: NextResponse.json(
                    {
                        error: "Invalid query parameters",
                        details: formattedErrors,
                    },
                    { status: 400 }
                ),
            };
        }

        return {
            data: null,
            error: NextResponse.json(
                { error: "Invalid query parameters" },
                { status: 400 }
            ),
        };
    }
}
