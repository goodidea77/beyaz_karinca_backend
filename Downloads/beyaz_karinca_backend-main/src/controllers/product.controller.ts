import { EntityManager, In } from "typeorm";
import { dataSource } from "../config/app-data-source";
import { AccountResponse } from "../types/account.types";
import { Request } from "express";
import { ProductService } from "../services/product.service";
import { ProductPlace } from "../models/ProductPlace";
import { ProductDao } from "../types/product.types";
import { ProductPlaceTask } from "../models/ProductPlaceTask";

export class ProductController {

  static async create(req: Request, res: AccountResponse) {
    const account = res.locals.account;
    const product = req.body as ProductDao;
    await dataSource.transaction(async (transaction: EntityManager) => {
      product.dealerId = account.dealerId;
      const savedData = await ProductService.create(product, transaction);
      if (product.productPlaces && product.productPlaces.length > 0) {
        product.productPlaces.forEach((p) => {
          p.placeId = p.id!;
          p.id = undefined;
          p.productId = savedData.id;
        });
        await transaction
          .getRepository(ProductPlace)
          .insert(product.productPlaces);
      }

      res.json(savedData);
    });
  }

  static async update(req: Request, res: AccountResponse) {
    // Gelen veriden product ve productPlaces bilgisini ayırıyoruz
    const product = req.body as ProductDao;
    const newProductPlaces = product.productPlaces; // request'ten gelen yeni product_places
    product.productPlaces = undefined; // product entity'sinden ayırıyoruz
  
    await dataSource.transaction(async (transaction: EntityManager) => {
      // 1. Ürünü güncelle
      const savedData = await ProductService.update(product, transaction);
  
      // 2. Mevcut product_places kayıtlarını çek (veritabanındaki kayıtlar)
      const existingProductPlaces = await transaction.getRepository(ProductPlace).find({
        where: { productId: savedData.id },
      });
  
      // 3. Diff işlemi
      // Mevcut kayıtların placeId'lerini elde ediyoruz
      const existingPlaceIds = existingProductPlaces.map((p) => p.placeId);
      // Gelen verideki placeId bilgisi, p.id olarak geliyor (request'ten)
      const newPlaceIds = (newProductPlaces || []).map((p) => p.id);
  
      // Eklenmesi gerekenler: Yeni listede olup, mevcut listede bulunmayan kayıtlar
      const placesToAdd = (newProductPlaces || []).filter((p) => !existingPlaceIds.includes(p.id!));
      // Silinmesi gerekenler: Mevcut listede olup, yeni listede yer almayan kayıtlar
      const placesToRemove = existingProductPlaces.filter((p) => !newPlaceIds.includes(p.placeId));
  
      // 4. Silme işlemi: İlgili task kayıtlarını ve product_places kayıtlarını toplu sorgu ile siliyoruz
      if (placesToRemove.length > 0) {
        const productPlaceIdsToRemove = placesToRemove.map((p) => p.id);
        await transaction.getRepository(ProductPlaceTask).softDelete({ productPlaceId: In(productPlaceIdsToRemove) });
        await transaction.getRepository(ProductPlace).softDelete({ id: In(productPlaceIdsToRemove) });
      }
  
      // 5. Ekleme işlemi: Yeni product_places kayıtlarını ekliyoruz
      if (placesToAdd.length > 0) {
        placesToAdd.forEach((p) => {
          // Gelen veride p.id, aslında eklenecek placeId'dir.
          p.placeId = p.id!;
          p.id = undefined; // yeni kayıt olduğundan id'yi temizliyoruz
          p.productId = savedData.id;
        });
        await transaction.getRepository(ProductPlace).insert(placesToAdd);
      }
  
      // (Opsiyonel) Eğer güncellenmesi gereken ek alanlar varsa, mevcut kayıtlarda güncelleme yapılabilir.
  
      res.json(savedData);
    });
  }
  

  static async getAll(req: Request, res: AccountResponse) {
    const account = res.locals.account;
    const { page, limit } = req.body as { page?: number; limit?: number };
    const products = await ProductService.getAll(account, { page, limit });
    res.json(products);
  }

  static async get(req: Request, res: AccountResponse) {
    const { id } = req.body as { id: number };
    const product = await ProductService.get(id);
    res.json(product);
  }

  static async delete(req: Request, res: AccountResponse) {
    const { id } = req.body as { id: number };
    await dataSource.transaction(async (transaction: EntityManager) => {
      await ProductService.delete(id, transaction);
    });
    res.json();
  }
}
