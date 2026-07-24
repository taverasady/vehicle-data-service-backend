import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module';
import { IngestionService } from './ingestion.service';
import { VpicClient } from './vpic.client';

@Module({
  imports: [PersistenceModule],
  providers: [VpicClient, IngestionService],
  exports: [IngestionService, VpicClient],
})
export class IngestionModule {}
