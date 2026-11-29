/**
 * PM2 process definition — AD-7 / FR-9 (CPU exit + autorestart).
 *
 * The in-process CpuMonitor samples main-process CPU every 60s and calls
 * process.exit(1) when utilization is strictly above 70%. PM2 autorestart
 * starts a fresh process; MongoDB data (Policies, pending Events) survives.
 *
 * Production: npm run build && pm2 start ecosystem.config.cjs
 * Logs: pm2 logs policies-parser
 */
module.exports = {
  apps: [
    {
      name: 'policies-parser',
      script: 'dist/src/main.js',
      instances: 1,
      autorestart: true,
      watch: false,
      max_memory_restart: '1G',
      env: {
        NODE_ENV: 'production',
      },
    },
  ],
};