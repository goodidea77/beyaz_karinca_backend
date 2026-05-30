import {
    Entity,
    PrimaryGeneratedColumn,
    CreateDateColumn,
    DeleteDateColumn,
    UpdateDateColumn,
    JoinColumn,
    Column,
    ManyToOne,
  } from "typeorm";
import { ProductPlace } from "./ProductPlace";
import { Task } from "./Task";
  
  @Entity({ name: "product_place_tasks" })
  export class ProductPlaceTask {
    @PrimaryGeneratedColumn({ name: "id", type: "int" })
    id: number;
    
    @ManyToOne(() => ProductPlace, (productPlace) => productPlace.productPlaceTasks, { onDelete: "RESTRICT" })
    @JoinColumn({name : "product_place_id"})
    productPlace : ProductPlace;

    @Column({ name: "product_place_id", type: "int" })
    productPlaceId : number;

    @ManyToOne(() => Task, (task) => task.productPlaceTask, { onDelete: "RESTRICT" })
    @JoinColumn({name : "task_id"})
    task : Task;
    
    @Column({ name: "task_id", type: "int" })
    taskId : number;

    @Column({ name: "is_available", type: "boolean" })
    isAvailable : boolean;

    @Column({ name: "in_stock", type: "boolean" })
    inStock : boolean;

    @Column({ name: "open_sale", type: "boolean" })
    openSale : boolean;
  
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
  