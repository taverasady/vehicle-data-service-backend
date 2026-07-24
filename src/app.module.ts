import { Module } from '@nestjs/common';
import { GraphQLModule } from '@nestjs/graphql';
import { ApolloDriver, ApolloDriverConfig } from '@nestjs/apollo';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LoggerModule } from 'nestjs-pino';
import { AppConfigModule } from './config/config.module';
import { AppConfigService } from './config/config.service';
import { IngestionModule } from './ingestion/ingestion.module';
import { MakeEntity } from './persistence/entities/make.entity';
import { VehicleTypeEntity } from './persistence/entities/vehicle-type.entity';
import { VehiclesModule } from './vehicles/vehicles.module';

@Module({
  imports: [
    AppConfigModule,
    LoggerModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        pinoHttp: {
          level: config.logLevel,
          transport:
            config.env === 'development'
              ? {
                  target: 'pino-pretty',
                  options: {
                    singleLine: true,
                    colorize: true,
                  },
                }
              : undefined,
          autoLogging: true,
          redact: ['req.headers.authorization'],
        },
      }),
    }),
    TypeOrmModule.forRootAsync({
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        type: 'postgres' as const,
        host: config.database.host,
        port: config.database.port,
        username: config.database.username,
        password: config.database.password,
        database: config.database.name,
        ssl: config.database.ssl ? { rejectUnauthorized: false } : false,
        entities: [MakeEntity, VehicleTypeEntity],
        synchronize: config.database.synchronize,
        logging: config.env === 'development',
      }),
    }),
    GraphQLModule.forRootAsync<ApolloDriverConfig>({
      driver: ApolloDriver,
      inject: [AppConfigService],
      useFactory: (config: AppConfigService) => ({
        // In-memory schema so production Docker images (dist-only) do not need src/
        autoSchemaFile: true,
        sortSchema: true,
        introspection: config.env !== 'production',
        context: ({ req }: { req: unknown }) => ({ req }),
      }),
    }),
    IngestionModule,
    VehiclesModule,
  ],
})
export class AppModule {}
