import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  Unique,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { StageLocation } from './stage-location.entity';

/** A passenger asking to be told when a matatu reaches a stage. */
@Entity('stage_watches')
@Unique(['userId', 'stageLocationId'])
export class StageWatch {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @ManyToOne(() => User, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'userId' })
  user: User;

  @Column()
  stageLocationId: number;

  @ManyToOne(() => StageLocation, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'stageLocationId' })
  stageLocation: StageLocation;
}