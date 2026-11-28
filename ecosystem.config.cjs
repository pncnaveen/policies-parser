/** PM2 process definition — AD-7 ops seed (CPU exit + autorestart). */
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