const path = require('path');
const { execSync } = require('child_process');

// Netlify gives the commit; elsewhere git knows it.
const commit = () => {
  if (process.env.COMMIT_REF) return process.env.COMMIT_REF.slice(0, 7);
  try {
    return execSync('git rev-parse --short HEAD', { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
  } catch {
    return 'local';
  }
};

module.exports = {
  // Shown in the "Under the hood" section.
  env: {
    SITE_COMMIT: commit(),
    SITE_BUILT_AT: new Date().toISOString(),
    CONTENT_API_URL: process.env.BACKEND_GRAPHQL_URL,
    // The contact form. Set it only to try the form with another backend.
    CONTACT_API_URL:
      process.env.CONTACT_API_URL || process.env.BACKEND_GRAPHQL_URL?.replace(/\/graphql\/?$/, '/contact'),
  },
  sassOptions: {
    includePaths: [path.join(__dirname, 'styles')],
    quietDeps: true,
    silenceDeprecations: ['legacy-js-api', 'import'],
  },
  images: {
    remotePatterns: [
      { hostname: 'res.cloudinary.com' },
      { hostname: '127.0.0.1' },
    ],
    unoptimized: true,
  },
  output: 'export',
  transpilePackages: [
    'lenis',
    'split-type',
    'gsap',
    'cannon-es',
    'html-react-parser',
    'react-svg',
  ],
};