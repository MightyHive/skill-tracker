import "next-auth";

declare module "next-auth" {
    interface Session {
        user: {
            id: string;
            email: string;
            name: string;
            image?: string;
            role: "team_member" | "manager" | "admin" | "skill_category_owner";
        };
    }

    interface User {
        id: string;
        email: string;
        name: string;
        image?: string;
    }
}

declare module "next-auth/jwt" {
    interface JWT {
        id: string;
        role?: string;
    }
}
