import {
    Entity,
    PrimaryGeneratedColumn,
    CreateDateColumn,
    DeleteDateColumn,
    UpdateDateColumn,
    ManyToOne,
    JoinColumn,
    Column,
    OneToMany,
  } from "typeorm";
import { Product } from "./Product";
import { Place } from "./Place";
import { ProductPlaceTask } from "./ProductPlaceTask";
  
  @Entity({ name: "product_places" })
  export class ProductPlace {
    @PrimaryGeneratedColumn({ name: "id", type: "int" })
    id: number;
    
    @ManyToOne(() => Product, (product) => product.id, { onDelete: "RESTRICT" })
    @JoinColumn({name : "product_id"})
    product : Product;

    @Column({ name: "product_id", type: "int" })
    productId : number;

    @ManyToOne(() => Place, (place) => place.id, { onDelete: "RESTRICT" })
    @JoinColumn({name : "place_id"})
    place : Place;

    @Column({ name: "place_id", type: "int" })
    placeId : number;

    @OneToMany(() => ProductPlaceTask, (productPlaceTask) => productPlaceTask.productPlace, { cascade: ["soft-remove"] })
    productPlaceTasks: ProductPlaceTask[];
  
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
  