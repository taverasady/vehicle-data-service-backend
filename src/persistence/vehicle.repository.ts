import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PersistenceError } from '../common/errors/domain.errors';
import { MakeWithTypesDto, MakeDto, VehicleTypeDto } from '../ingestion/types';
import { MakeEntity } from './entities/make.entity';
import { VehicleTypeEntity } from './entities/vehicle-type.entity';

@Injectable()
export class VehicleRepository {
  constructor(
    @InjectRepository(MakeEntity)
    private readonly makeRepository: Repository<MakeEntity>,
    @InjectRepository(VehicleTypeEntity)
    private readonly vehicleTypeRepository: Repository<VehicleTypeEntity>,
  ) {}

  async countMakes(): Promise<number> {
    try {
      return await this.makeRepository.count();
    } catch (error) {
      throw new PersistenceError('Failed to count makes', error);
    }
  }

  async upsertMakeWithTypes(
    make: MakeDto,
    vehicleTypes: VehicleTypeDto[],
  ): Promise<void> {
    try {
      await this.makeRepository.manager.transaction(async (manager) => {
        await manager.getRepository(MakeEntity).save({
          makeId: make.makeId,
          makeName: make.makeName,
        });

        await manager.getRepository(VehicleTypeEntity).delete({
          makeId: make.makeId,
        });

        if (vehicleTypes.length === 0) {
          return;
        }

        await manager.getRepository(VehicleTypeEntity).insert(
          vehicleTypes.map((vehicleType) => ({
            makeId: make.makeId,
            typeId: vehicleType.typeId,
            typeName: vehicleType.typeName,
          })),
        );
      });
    } catch (error) {
      throw new PersistenceError(
        `Failed to persist make ${make.makeId}`,
        error,
      );
    }
  }

  async findMakes(options: {
    limit: number;
    offset: number;
    name?: string;
  }): Promise<MakeWithTypesDto[]> {
    try {
      const query = this.makeRepository
        .createQueryBuilder('make')
        .leftJoinAndSelect('make.vehicleTypes', 'vehicleType')
        .orderBy('make.makeName', 'ASC')
        .addOrderBy('vehicleType.typeName', 'ASC')
        .take(options.limit)
        .skip(options.offset);

      if (options.name) {
        query.andWhere('LOWER(make.makeName) LIKE LOWER(:name)', {
          name: `%${options.name}%`,
        });
      }

      const makes = await query.getMany();

      return makes.map((make) => ({
        makeId: make.makeId,
        makeName: make.makeName,
        vehicleTypes: (make.vehicleTypes ?? []).map((vehicleType) => ({
          typeId: vehicleType.typeId,
          typeName: vehicleType.typeName,
        })),
      }));
    } catch (error) {
      throw new PersistenceError('Failed to query makes', error);
    }
  }
}
