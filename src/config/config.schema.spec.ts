import { loadConfig } from './config.schema';

describe('loadConfig', () => {
  const baseEnv = {
    NODE_ENV: 'test',
    PORT: '4000',
    LOG_LEVEL: 'error',
    DATABASE_HOST: 'db',
    DATABASE_PORT: '5433',
    DATABASE_USER: 'user',
    DATABASE_PASSWORD: 'pass',
    DATABASE_NAME: 'vehicles_test',
    DATABASE_SSL: 'false',
    VPIC_BASE_URL: 'https://example.test/api/vehicles',
    INGEST_ON_STARTUP: 'false',
    INGEST_FORCE: 'true',
    INGEST_CONCURRENCY: '5',
    INGEST_MAKES_LIMIT: '10',
  };

  it('parses and maps environment variables', () => {
    const config = loadConfig(baseEnv);

    expect(config.port).toBe(4000);
    expect(config.env).toBe('test');
    expect(config.database.host).toBe('db');
    expect(config.database.port).toBe(5433);
    expect(config.vpic.baseUrl).toBe('https://example.test/api/vehicles');
    expect(config.ingest.onStartup).toBe(false);
    expect(config.ingest.force).toBe(true);
    expect(config.ingest.concurrency).toBe(5);
    expect(config.ingest.makesLimit).toBe(10);
  });

  it('applies development defaults for makes limit', () => {
    const config = loadConfig({
      NODE_ENV: 'development',
    });

    expect(config.ingest.makesLimit).toBe(25);
    expect(config.port).toBe(3000);
    expect(config.database.synchronize).toBe(true);
  });

  it('does not default makes limit in production', () => {
    const config = loadConfig({
      NODE_ENV: 'production',
      DATABASE_SYNCHRONIZE: 'false',
    });

    expect(config.ingest.makesLimit).toBeUndefined();
    expect(config.database.synchronize).toBe(false);
  });

  it('throws on invalid configuration', () => {
    expect(() =>
      loadConfig({
        NODE_ENV: 'staging',
      }),
    ).toThrow(/Invalid configuration/);
  });
});
