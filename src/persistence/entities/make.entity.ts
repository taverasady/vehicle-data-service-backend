import { Column, Entity, OneToMany, PrimaryColumn } from 'typeorm';
import { VehicleTypeEntity } from './vehicle-type.entity';

@Entity({ name: 'makes' })
export class MakeEntity {
  @PrimaryColumn({ name: 'make_id', type: 'int' })
  makeId!: number;

  @Column({ name: 'make_name', type: 'varchar', length: 255 })
  makeName!: string;

  @OneToMany(() => VehicleTypeEntity, (vehicleType) => vehicleType.make, {
    cascade: true,
  })
  vehicleTypes!: VehicleTypeEntity[];
}
