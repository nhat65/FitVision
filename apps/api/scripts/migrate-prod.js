/**
 * Chạy migration trên bản build production (dist).
 * Dùng trong bước pre-deploy của Render/Railway:
 *   npm run build -w @fitvision/api
 *   npm run migration:run:prod -w @fitvision/api
 */
const path = require('path');

async function main() {
  const configPath = path.join(__dirname, '..', 'dist', 'configs', 'orm.config.js');

  let loaded;
  try {
    // eslint-disable-next-line import/no-dynamic-require
    loaded = require(configPath);
  } catch (error) {
    console.error(
      `Cannot load compiled datasource at ${configPath}. Did you run "npm run build -w @fitvision/api"?`,
    );
    throw error;
  }

  const dataSource = loaded.default ?? loaded;

  await dataSource.initialize();
  try {
    const applied = await dataSource.runMigrations();
    if (applied.length === 0) {
      console.log('No pending migrations.');
    } else {
      console.log(`Applied ${applied.length} migration(s):`);
      for (const migration of applied) {
        console.log(`  - ${migration.name}`);
      }
    }
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error) => {
  console.error('Migration failed:', error);
  process.exit(1);
});
