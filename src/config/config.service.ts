import { Injectable } from '@nestjs/common';
import { AppConfig, loadConfig } from './config.schema';

@Injectable()
export class AppConfigService {
  private readonly config: AppConfig;

  constructor() {
    this.config = loadConfig();
  }

  get values(): AppConfig {
    return this.config;
  }

  get env(): AppConfig['env'] {
    return this.config.env;
  }

  get port(): number {
    return this.config.port;
  }

  get logLevel(): AppConfig['logLevel'] {
    return this.config.logLevel;
  }

  get database(): AppConfig['database'] {
    return this.config.database;
  }

  get vpic(): AppConfig['vpic'] {
    return this.config.vpic;
  }

  get ingest(): AppConfig['ingest'] {
    return this.config.ingest;
  }

  get isProduction(): boolean {
    return this.config.env === 'production';
  }

  get isTest(): boolean {
    return this.config.env === 'test';
  }
}
