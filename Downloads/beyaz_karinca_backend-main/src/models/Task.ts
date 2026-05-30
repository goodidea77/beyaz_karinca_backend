import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  DeleteDateColumn,
  UpdateDateColumn,
  ManyToOne,
  JoinColumn,
  OneToMany,
} from "typeorm";
import { Account } from "./Account";
import { TaskStatus } from "../types/task.types";
import { Place } from "./Place";
import { Image } from "./Image";
import { ProductPlaceTask } from "./ProductPlaceTask";
import { Dealer } from "./Dealer";

@Entity({ name: "tasks" })
export class Task {
  @PrimaryGeneratedColumn({ name: "id", type: "int" })
  id: number;

  @Column({ name: "status", type: "enum", enum: TaskStatus })
  status: TaskStatus;

  @Column({ name: "description", type: "text" })
  description: string;

  @Column({ name: "start_lat", type: "double" })
  startLat: number;

  @Column({ name: "start_lng", type: "double" })
  startLng: number;

  @Column({ name: "finish_lat", type: "double" })
  finishLat: number;

  @Column({ name: "finish_lng", type: "double" })
  finishLng: number;

  @Column({
    name: "started_at",
    type: "timestamp",
  })
  startedAt: Date;

  @Column({
    name: "finished_at",
    type: "timestamp",
  })
  finishedAt: Date;

  @ManyToOne(() => Account, (account) => account.id, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "account_id" })
  account: Account;

  @Column({ name: "account_id", type: "int" })
  accountId: number;

  @ManyToOne(() => Place, (place) => place.id, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "place_id" })
  place: Place;

  @ManyToOne(() => Dealer, (dealer) => dealer.id, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "dealer_id" })
  dealer: Dealer;

  @Column({ name: "dealer_id", type: "int", nullable: true })
  dealerId: number;

  @Column({ name: "place_id", type: "int" })
  placeId: number;

  @OneToMany(() => Image, (image) => image.task, { cascade: ["soft-remove"] })
  images: Image[];

  @OneToMany(
    () => ProductPlaceTask,
    (productPlaceTask) => productPlaceTask.task,
    { cascade: ["soft-remove"] }
  )
  productPlaceTask: ProductPlaceTask[];

  @CreateDateColumn({
    name: "created_at",
    type: "timestamp",
    default: () => "CURRENT_TIMESTAMP",
  })
  createdAt: Date;

  @UpdateDateColumn({
    name: "updated_at",
    type: "timestamp",
    default: () => "CURRENT_TIMESTAMP",
    onUpdate: "CURRENT_TIMESTAMP",
  })
  updatedAt: Date;

  @DeleteDateColumn({ name: "deleted_at", type: "timestamp", nullable: true })
  deletedAt: Date;
}
