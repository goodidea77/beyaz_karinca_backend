import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  DeleteDateColumn,
  UpdateDateColumn,
  JoinColumn,
  OneToMany,
} from "typeorm";
import { Dealer } from "./Dealer";
import { Title } from "./Title";
import { TimeZone } from "./TimeZone";
import { Task } from "./Task";
import { Image } from "./Image";

export enum ROLES {
  ADMIN = "ADMIN",
  DEALER = "DEALER",
  PERSONNEL = "PERSONNEL",
}

@Entity({ name: "accounts" })
export class Account {
  @PrimaryGeneratedColumn({ name: "id", type: "int" })
  id: number;

  @Column({ name: "name", type: "varchar", length: 50 })
  name: string;

  @Column({ name: "surname", type: "varchar", length: 50 })
  surname: string;

  @Column({ name: "email", type: "varchar", length: 50, unique: true })
  email: string;

  @Column({ name: "username", type: "varchar", length: 50, unique: true })
  username: string;

  @Column({ name: "password", type: "varchar", length: 100 })
  password: string;

  @Column({
    name: "active_directory_user",
    type: "varchar",
    length: 100,
    nullable: true,
  })
  activeDirectoryUser: string;

  @Column({ name: "tags", type: "json" })
  tags: object;

  @Column({ name: "force_change_password", type: "boolean", default: false })
  forceChangePassword: boolean;

  @Column({ name: "force_policy_password", type: "boolean", default: false })
  forcePolicyPassword: boolean;

  @Column({ name: "mdm_status", type: "boolean", default: false })
  mdmStatus: boolean;

  @Column({ name: "status", type: "boolean", default: true })
  status: boolean;

  @Column({ name: "field_personnel_status", type: "boolean", default: true })
  fieldPersonnelStatus: boolean;

  @Column({ name: "b2b_status", type: "boolean", default: false })
  b2bStatus: boolean;

  @Column({ name: "cities", type: "varchar" })
  cities: string;

  @Column({ name: "profile_image", type: "text" })
  profileImage: string;

  @Column({ name: "cover_image", type: "text" })
  coverImage: string;

  @ManyToOne(() => Dealer, (dealer) => dealer.id, { onDelete: "SET NULL", nullable: true })
  @JoinColumn({ name: "dealer_id" })
  dealer: Dealer;

  @Column({ name: "dealer_id", type: "int", nullable: true })
  dealerId: number;

  @ManyToOne(() => Title, (title) => title.id, { onDelete: "RESTRICT" })
  @JoinColumn({ name: "title_id" })
  title: Title;

  @Column({ name: "title_id", type: "int" })
  titleId: number;

  @ManyToOne(() => TimeZone, (timezone) => timezone.id, { nullable: true, onDelete: "SET NULL" })
  @JoinColumn({ name: "timezone_id" })
  timezone: TimeZone;

  @Column({ name: "timezone_id", type: "int", nullable: true })
  timezoneId: number;

  @Column({ name: "role", type: "enum", enum: ROLES })
  role: ROLES;

  @OneToMany(() => Task, (task) => task.account)
  tasks: Task[];

  @OneToMany(() => Image, (image) => image.account)
  images: Image[];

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
