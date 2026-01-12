/** @type {import('next').NextConfig} */
if (process.env.NODE_ENV === 'development') {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED = '0';
}

const nextConfig = {
    images: {
        domains: ['lh3.googleusercontent.com'], // For Google profile images
        remotePatterns: [
            {
                protocol: 'https',
                hostname: '**.supabase.co',
            },
        ],
    },
    experimental: {
        serverActions: {
            bodySizeLimit: '10mb', // For file uploads
        },
    },
};

export default nextConfig;
