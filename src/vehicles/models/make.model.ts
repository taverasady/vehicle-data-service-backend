import { Field, Int, ObjectType } from '@nestjs/graphql';
import { VehicleType } from './vehicle-type.model';

@ObjectType({ description: 'A vehicle make with associated vehicle types' })
export class Make {
  @Field(() => Int, { description: 'NHTSA make identifier' })
  makeId!: number;

  @Field({ description: 'Human-readable make name' })
  makeName!: string;

  @Field(() => [VehicleType], {
    description: 'Vehicle types available for this make',
  })
  vehicleTypes!: VehicleType[];
}
