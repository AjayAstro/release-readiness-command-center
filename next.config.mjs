/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // better-sqlite3 is a native addon and must not be bundled by the server build.
  serverExternalPackages: ["better-sqlite3"],
  // Ship the SQL migrations into the serverless function so the in-memory
  // demo database can build its schema at runtime on platforms like Vercel.
  outputFileTracingIncludes: {
    "/**": ["./drizzle/**/*"],
  },
};

export default nextConfig;
