import { Field, Int, ObjectType } from '@nestjs/graphql';

@ObjectType({ description: 'A vehicle type associated with a make' })
export class VehicleType {
  @Field(() => Int, { description: 'NHTSA vehicle type identifier' })
  typeId!: number;

  @Field({ description: 'Human-readable vehicle type name' })
  typeName!: string;
}
