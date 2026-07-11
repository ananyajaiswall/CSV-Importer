/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Produces a minimal self-contained server for the Docker runtime image.
  output: 'standalone',
};

export default nextConfig;
