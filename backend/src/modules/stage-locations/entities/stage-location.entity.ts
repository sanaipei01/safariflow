import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

/** Where a stage is on the map. The name matches the stage names used on routes. */
@Entity('stage_locations')
export class StageLocation {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ unique: true })
  name: string;

  @Column({ type: 'float' })
  latitude: number;

  @Column({ type: 'float' })
  longitude: number;
}