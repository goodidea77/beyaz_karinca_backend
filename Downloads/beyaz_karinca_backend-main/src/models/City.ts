import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    OneToMany,
  } from "typeorm";
import { Town } from "./Town";
import { Place } from "./Place";
  
  @Entity({ name: "city" })
  export class City {
    @PrimaryGeneratedColumn({ name: "id", type: "int" })
    id: number;
  
    @Column({ name: "name", type: "varchar", length: 100 })
    name: string;

    @Column({ name: "lat", type: "double"})
    lat: number;

    @Column({ name: "lng", type: "double"})
    lng: number;
  
    @OneToMany(() => Town, (town) => town.city)
    towns: Town[];

    @OneToMany(() => Place, (place) => place.city)
    places: Place[];
  }
  