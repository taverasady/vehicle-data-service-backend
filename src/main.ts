import { NestFactory } from '@nestjs/core';
import { Logger, PinoLogger } from 'nestjs-pino';
import { AppModule } from './app.module';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { AppConfigService } from './config/config.service';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, {
    bufferLogs: true,
  });

  const logger = app.get(Logger);
  app.useLogger(logger);

  const pinoLogger = await app.resolve(PinoLogger);
  pinoLogger.setContext('Bootstrap');
  app.useGlobalFilters(new GlobalExceptionFilter(pinoLogger));

  const config = app.get(AppConfigService);

  app.enableShutdownHooks();

  await app.listen(config.port);

  pinoLogger.info(
    {
      port: config.port,
      env: config.env,
      ingestOnStartup: config.ingest.onStartup,
    },
    'Application started',
  );

  const shutdown = async (signal: string): Promise<void> => {
    pinoLogger.info({ signal }, 'Shutdown signal received');
    await app.close();
    pinoLogger.info('Application shut down gracefully');
  };

  process.on('SIGINT', () => {
    void shutdown('SIGINT');
  });
  process.on('SIGTERM', () => {
    void shutdown('SIGTERM');
  });
}

bootstrap().catch((error: unknown) => {
  console.error(
    JSON.stringify({
      level: 'error',
      msg: 'Fatal startup error',
      err:
        error instanceof Error
          ? { message: error.message, stack: error.stack }
          : error,
    }),
  );
  process.exit(1);
});
