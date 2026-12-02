// Vercel serverless entry point: runs the Express API on the same Vercel
// project (and domain) as the React frontend, so it works on the free
// Hobby plan with no separate backend host. vercel.json rewrites every
// /api/* request here; Express still sees the original URL and routes it.
//
// Limitation: serverless functions cannot hold WebSocket connections, so
// Socket.IO live updates are disabled on Vercel. Data still loads through
// normal API calls; pages refresh their data when they are opened.

const vercelHost = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;

// Defaults that only matter for a long-running server or have an obvious
// value on Vercel, so they don't need to be set by hand.
process.env.PORT ||= '3000';
process.env.JWT_ACCESS_EXPIRES ||= '15m';
process.env.JWT_REFRESH_EXPIRES ||= '7d';
if (!process.env.CLIENT_URL && vercelHost) {
  process.env.CLIENT_URL = `https://${vercelHost}`;
}

let appPromise;

const loadApp = async () => {
  // Imported lazily so a missing environment variable becomes a readable
  // JSON error instead of a crashed function.
  const { validateEnvironment } = await import('../server/src/config/validateEnvironment.js');
  validateEnvironment();

  const [{ default: app }, { connectDatabase }] = await Promise.all([
    import('../server/src/app.js'),
    import('../server/src/config/database.js'),
  ]);
  await connectDatabase();
  return app;
};

export default async function handler(req, res) {
  try {
    appPromise ||= loadApp();
    const app = await appPromise;
    return app(req, res);
  } catch (error) {
    // Retry on the next request (e.g. after env vars are fixed or Atlas
    // becomes reachable) instead of caching the failure forever.
    appPromise = undefined;
    console.error('API startup failed:', error.message);
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        success: false,
        message: 'API is not configured correctly. Check the Vercel function logs.',
        details: error.validationErrors || null,
      })
    );
  }
}
