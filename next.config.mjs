/** @type {import('next').NextConfig} */
const nextConfig = {
  // No ESLint config/deps are installed in this project. Without this,
  // `next build` stalls forever at "Linting and checking validity of
  // types ..." (it tries to run/setup lint interactively in a
  // non-interactive shell). Skip lint during production builds;
  // `npm run lint` remains available separately if ESLint is added.
  eslint: {
    ignoreDuringBuilds: true,
  },
};

export default nextConfig;
