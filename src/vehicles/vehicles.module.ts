import { Module } from '@nestjs/common';
import { PersistenceModule } from '../persistence/persistence.module';
import { MakesResolver } from './makes.resolver';
import { VehiclesService } from './vehicles.service';

@Module({
  imports: [PersistenceModule],
  providers: [VehiclesService, MakesResolver],
})
export class VehiclesModule {}
