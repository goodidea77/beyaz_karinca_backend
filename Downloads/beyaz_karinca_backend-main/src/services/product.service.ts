import { EntityManager, In } from "typeorm";
import { dataSource } from "../config/app-data-source";
import { ProductPlace } from "../models/ProductPlace";
import {
  ProductCreateDao,
  ProductDao,
  ProductPlaceDao,
  ProductPlaceTaskCreateDao,
} from "../types/product.types";
import { Product } from "../models/Product";
import { ProductPlaceTask } from "../models/ProductPlaceTask";
import { Account, ROLES } from "../models/Account";
import { City } from "../models/City";
import { TaskAvailability } from "../types/task.types";
import { PaginationParams, PaginatedResult, parsePagination } from "../types/pagination.types";

export class ProductService {
  static async create(
    productDao: ProductCreateDao,
    transaction: EntityManager
  ) {
    return await transaction.getRepository(Product).save(productDao);
  }

  static async createPlace(
    productPlaceDao: ProductPlaceDao,
    transaction: EntityManager
  ) {
    return await transaction.getRepository(ProductPlace).save(productPlaceDao);
  }

  static async createPlaceTasksBulk(
    availabilityDao: TaskAvailability,
    transaction: EntityManager
  ): Promise<void> {
    const productIds = availabilityDao.products.map(p => p.id);

    const productPlaces = await transaction
      .getRepository(ProductPlace)
      .find({
        where: {
          placeId: availabilityDao.placeId,
          productId: In(productIds),
        },
      });

    const placeMap = new Map<number, number>(
      productPlaces.map(pp => [pp.productId, pp.id])
    );


    const tasksToInsert: ProductPlaceTaskCreateDao[] = [];
    for (const prod of availabilityDao.products) {
      const ppId = placeMap.get(prod.id);
      if (!ppId) continue; 

      tasksToInsert.push({
        taskId: availabilityDao.taskId,
        productPlaceId: ppId,
        openSale: prod.openSale,
        inStock: prod.inStock,
        barcode: prod.barcode,
        productId: prod.id,
        isAvailable: prod.isAvailable,
      });
    }

    if (tasksToInsert.length > 0) {
      await transaction
        .createQueryBuilder()
        .insert()
        .into(ProductPlaceTask)
        .values(tasksToInsert)
        .execute();
    }
  }


  static async createPlaceTask(
    productPlaceTaskCreateDao: ProductPlaceTaskCreateDao,
    transaction: EntityManager
  ) {
    const productPlace = await transaction.getRepository(ProductPlace).findOne({
      where: {
        placeId: productPlaceTaskCreateDao.productPlaceId,
        productId: productPlaceTaskCreateDao.productId,
      },
    });

    if(!productPlace){
      return;
    }

    if(!productPlace.placeId){
      return;
    }

    productPlaceTaskCreateDao.productPlaceId = productPlace.id;

    return await transaction
      .getRepository(ProductPlaceTask)
      .save(productPlaceTaskCreateDao);
  }

  static async update(product: ProductDao, transaction: EntityManager) {
    return await transaction.getRepository(Product).save(product);
  }

  static async findForUpdate(id: number, transaction: EntityManager) {
    const product = await transaction
      .getRepository(Product)
      .findOneOrFail({ where: { id }, lock: { mode: "pessimistic_read" } });
    return product;
  }

  static async findProductsByPlaceId(id: number, brandId: number) {
    const productPlaces = await dataSource.getRepository(ProductPlace).find({
      where: {
        placeId: id,
        product: { dealerId: brandId },
      },
      relations: ["product"],
    });
    return productPlaces.map((p) => p.product);
  }

  static async updatePlace(place: ProductPlace, transaction: EntityManager) {
    return await transaction.getRepository(ProductPlace).save(place);
  }

  static async updateAllPlacesByPlaceId(
    placeId: number,
    transaction: EntityManager
  ) {
    return await transaction
      .createQueryBuilder()
      .update(ProductPlace)
      .set({ isAvailable: false })
      .where("placeId = :placeId", { placeId })
      .execute();
  }

  static async findForUpdatePlace(
    placeId: number,
    barcode: string,
    transaction: EntityManager
  ) {
    const product = await transaction
      .getRepository(ProductPlace)
      .findOneOrFail({
        where: {
          placeId: placeId,
          product: {
            barcode: barcode,
          },
        },
        lock: { mode: "pessimistic_read" },
      });
    return product;
  }

  static async getAll(account: Account, pagination?: PaginationParams): Promise<PaginatedResult<Product>> {
    const { skip, take, page, limit } = parsePagination(pagination ?? {});
    const where = account.role === ROLES.ADMIN ? {} : { dealerId: account.dealerId };

    const [products, total] = await dataSource.getRepository(Product).findAndCount({
      where,
      order: { name: "ASC" },
      skip,
      take,
    });

    return {
      data: products,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async get(id: number): Promise<Partial<any>> {
    const product = await dataSource.getRepository(Product).findOne({
      where: { id },
      relations: ["productPlaces.place.city"],
    });

    if (!product) {
      throw new Error("Product not found");
    }

    const uniqueCities = new Map<string, City>();

    product.productPlaces.forEach((pp) => {
      if (pp.place) {
        const city = pp.place.city;
        uniqueCities.set(city.id.toString(), city);
      }
    });
    const uniqueCitiesArr = Array.from(uniqueCities.values());
    uniqueCitiesArr.forEach((uca: any) => {
      uca.places = [];
      product.productPlaces.forEach((pp) => {
        if (pp.place) {
          if (uca.id === pp.place.city.id) {
            uca.places.push({
              id: pp.place.id,
              name: pp.place.name,
            });
          }
        }
      });
    });

    return {
      ...product,
      productPlaces: uniqueCitiesArr,
    };
  }

  static async delete(id: number, transaction: EntityManager): Promise<void> {
    await transaction.getRepository(Product).softDelete({
      id,
    });
  }

  static async deletePlaces(
    productId: number,
    transaction: EntityManager
  ): Promise<void> {
    // Find all product places for the given productId.
    const productPlaces = await transaction.getRepository(ProductPlace).find({
      where: { productId },
    });

    if (productPlaces.length > 0) {
      // Extract all productPlace IDs.
      const placeIds = productPlaces.map((p) => p.id);
      // Delete all tasks associated with these product places in a single query.
      await transaction
        .getRepository(ProductPlaceTask)
        .softDelete({ productPlaceId: In(placeIds) });
    }

    // Delete the product places in a single query.
    await transaction.getRepository(ProductPlace).softDelete({
      productId,
    });
  }
}
