import { Injectable } from '@nestjs/common';
import { VehicleRepository } from '../persistence/vehicle.repository';
import { Make } from './models/make.model';

@Injectable()
export class VehiclesService {
  constructor(private readonly vehicleRepository: VehicleRepository) {}

  async findMakes(args: {
    limit?: number;
    offset?: number;
    name?: string;
  }): Promise<Make[]> {
    const limit = Math.min(Math.max(args.limit ?? 50, 1), 500);
    const offset = Math.max(args.offset ?? 0, 0);

    return this.vehicleRepository.findMakes({
      limit,
      offset,
      name: args.name,
    });
  }
}
