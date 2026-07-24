import { Args, Int, Query, Resolver } from '@nestjs/graphql';
import { Make } from './models/make.model';
import { VehiclesService } from './vehicles.service';

@Resolver(() => Make)
export class MakesResolver {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Query(() => [Make], {
    name: 'makes',
    description:
      'Returns transformed vehicle makes and their vehicle types from the persistent datastore.',
  })
  async makes(
    @Args('limit', {
      type: () => Int,
      nullable: true,
      description: 'Maximum number of makes to return (default 50, max 500)',
    })
    limit?: number,
    @Args('offset', {
      type: () => Int,
      nullable: true,
      description: 'Number of makes to skip for pagination',
    })
    offset?: number,
    @Args('name', {
      type: () => String,
      nullable: true,
      description: 'Optional case-insensitive make name filter',
    })
    name?: string,
  ): Promise<Make[]> {
    return this.vehiclesService.findMakes({ limit, offset, name });
  }
}
