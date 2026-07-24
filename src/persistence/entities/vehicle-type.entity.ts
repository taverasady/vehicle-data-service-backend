import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from 'typeorm';
import { MakeEntity } from './make.entity';

@Entity({ name: 'vehicle_types' })
export class VehicleTypeEntity {
  @PrimaryColumn({ name: 'make_id', type: 'int' })
  makeId!: number;

  @PrimaryColumn({ name: 'type_id', type: 'int' })
  typeId!: number;

  @Column({ name: 'type_name', type: 'varchar', length: 255 })
  typeName!: string;

  @ManyToOne(() => MakeEntity, (make) => make.vehicleTypes, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'make_id' })
  make!: MakeEntity;
}
