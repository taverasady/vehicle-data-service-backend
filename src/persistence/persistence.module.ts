import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { MakeEntity } from './entities/make.entity';
import { VehicleTypeEntity } from './entities/vehicle-type.entity';
import { VehicleRepository } from './vehicle.repository';

@Module({
  imports: [TypeOrmModule.forFeature([MakeEntity, VehicleTypeEntity])],
  providers: [VehicleRepository],
  exports: [VehicleRepository, TypeOrmModule],
})
export class PersistenceModule {}
