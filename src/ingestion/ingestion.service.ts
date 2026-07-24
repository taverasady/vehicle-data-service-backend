import { Injectable, OnModuleInit } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { AppConfigService } from '../config/config.service';
import { VehicleRepository } from '../persistence/vehicle.repository';
import { MakeDto } from './types';
import { VpicClient } from './vpic.client';

@Injectable()
export class IngestionService implements OnModuleInit {
  private running = false;

  constructor(
    private readonly config: AppConfigService,
    private readonly vpicClient: VpicClient,
    private readonly vehicleRepository: VehicleRepository,
    private readonly logger: PinoLogger,
  ) {
    this.logger.setContext(IngestionService.name);
  }

  onModuleInit(): void {
    if (!this.config.ingest.onStartup || this.config.isTest) {
      this.logger.info('Skipping startup ingestion');
      return;
    }

    // Fire-and-forget so GraphQL can serve while ingestion continues.
    void this.run().catch((error: unknown) => {
      this.logger.error({ err: error }, 'Startup ingestion failed');
    });
  }

  async run(force = this.config.ingest.force): Promise<{
    processed: number;
    failed: number;
    skipped: boolean;
  }> {
    if (this.running) {
      this.logger.warn('Ingestion already in progress');
      return { processed: 0, failed: 0, skipped: true };
    }

    this.running = true;

    try {
      const existingCount = await this.vehicleRepository.countMakes();
      if (existingCount > 0 && !force) {
        this.logger.info(
          { existingCount },
          'Skipping ingestion because data already exists',
        );
        return { processed: 0, failed: 0, skipped: true };
      }

      this.logger.info('Starting vPIC data ingestion');
      let makes = await this.vpicClient.getAllMakes();

      if (this.config.ingest.makesLimit) {
        makes = makes.slice(0, this.config.ingest.makesLimit);
      }

      this.logger.info(
        {
          makeCount: makes.length,
          concurrency: this.config.ingest.concurrency,
        },
        'Fetched makes from vPIC',
      );

      const { processed, failed } = await this.processMakes(makes);

      this.logger.info({ processed, failed }, 'Ingestion completed');
      return { processed, failed, skipped: false };
    } finally {
      this.running = false;
    }
  }

  private async processMakes(
    makes: MakeDto[],
  ): Promise<{ processed: number; failed: number }> {
    const concurrency = this.config.ingest.concurrency;
    let index = 0;
    let processed = 0;
    let failed = 0;

    const workers = Array.from({ length: concurrency }, async () => {
      while (index < makes.length) {
        const currentIndex = index;
        index += 1;
        const make = makes[currentIndex];

        try {
          const vehicleTypes = await this.vpicClient.getVehicleTypesForMakeId(
            make.makeId,
          );
          await this.vehicleRepository.upsertMakeWithTypes(make, vehicleTypes);
          processed += 1;
        } catch (error: unknown) {
          failed += 1;
          this.logger.error(
            {
              err: error,
              makeId: make.makeId,
              makeName: make.makeName,
            },
            'Failed to ingest make; continuing with remaining makes',
          );
        }
      }
    });

    await Promise.all(workers);
    return { processed, failed };
  }
}
