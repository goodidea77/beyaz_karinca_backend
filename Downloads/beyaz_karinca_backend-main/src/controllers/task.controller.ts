/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { Request } from "express";
import { AccountResponse } from "../types/account.types";
import {
  TaskAvailability,
  TaskCompleteDao,
  TaskDao,
  TaskHistoryDao,
  TaskImageDao,
  TaskNoteDao,
  TaskStartDao,
  TaskStatus,
} from "../types/task.types";
import { TaskService } from "../services/task.service";
import { dataSource } from "../config/app-data-source";
import { EntityManager } from "typeorm";
import { ProductService } from "../services/product.service";
import { Image } from "../models/Image";
import { Product } from "../models/Product";
import { ROLES } from "../models/Account";

interface RichProduct extends Product {
  inStock: boolean;
  isAvailable: boolean;
  openSale: boolean;
}
export class TaskController {
  static async checkOngoing(req: Request, res: AccountResponse) {
    const account = res.locals.account;
    const taskList = await TaskService.checkActiveTask(account);
    res.json({
      task: taskList,
    });
  }

  static async start(req: Request, res: AccountResponse) {
    const account = res.locals.account;
    const taskStartDao = req.body as TaskStartDao;
    const task = await TaskService.initiate(taskStartDao, account);
    const productsRelatedPlace = await ProductService.findProductsByPlaceId(
      taskStartDao.placeId,
      taskStartDao.brandId
    );
    const lastTaskProducts = await TaskService.getLastOneWithProductsByPlace(
      taskStartDao.placeId,
      taskStartDao.brandId
    );

    const combinedProducts: RichProduct[] = productsRelatedPlace.map((prp) => ({
      ...prp,
      inStock: false,
      isAvailable: false,
      openSale: false,
    }));

    if (lastTaskProducts) {
      combinedProducts.forEach((prp) => {
        lastTaskProducts.forEach((ltp) => {
          if (prp.id === ltp.productPlace.product.id) {
            prp.inStock = ltp.inStock;
            prp.isAvailable = ltp.isAvailable;
            prp.openSale = ltp.openSale;
          }
        });
      });
    }

    res.json({
      products: combinedProducts,
      task: task,
    });
  }

  static async uploadImages(req: Request, res: AccountResponse) {
    const taskImageDao = req.body as TaskImageDao;
    const account = res.locals.account;
    await dataSource.transaction(async (transaction: EntityManager) => {
      const taskForUpdate = await TaskService.findForUpdate(
        taskImageDao.taskId,
        transaction
      );
      taskForUpdate.status = TaskStatus.SHELVE_START;
      const updatedTask = await TaskService.update(taskForUpdate, transaction);
      const promises = taskImageDao.images.map((imagePath) => {
        return transaction.getRepository(Image).save({
          accountId: account.id,
          taskId: updatedTask.id,
          imagePath: imagePath,
          type: taskImageDao.type,
        });
      });

      await Promise.all(promises);

      res.json(updatedTask);
    });
  }

  static async availability(req: Request, res: AccountResponse) {
    const availabilityDao = req.body as TaskAvailability;
    await dataSource.transaction(async (transaction: EntityManager) => {
      const taskForUpdate = await TaskService.findForUpdate(
        availabilityDao.taskId,
        transaction
      );
      taskForUpdate.status = TaskStatus.AVAILABILITY;
      /*
      const promises = availabilityDao.products.map((product) => {
        return ProductService.createPlaceTask(
          {
            taskId: availabilityDao.taskId,
            productPlaceId: availabilityDao.placeId,
            openSale: product.openSale,
            inStock: product.inStock,
            barcode: product.barcode,
            productId: product.id,
            isAvailable: product.isAvailable,
          },
          transaction
        );      
      });

      await Promise.all(promises);
      */
      
      await ProductService.createPlaceTasksBulk(availabilityDao,transaction);
      
      if(availabilityDao.finishedAt){
        if (
          availabilityDao.description &&
          availabilityDao.description.length > 0
        ) {
          taskForUpdate.description = availabilityDao.description;
        }
  
        taskForUpdate.status = TaskStatus.COMPLETE;
        taskForUpdate.finishedAt = new Date(availabilityDao.finishedAt);
        taskForUpdate.startedAt = new Date(availabilityDao.startedAt);
        taskForUpdate.finishLat = availabilityDao.finishLat;
        taskForUpdate.finishLng = availabilityDao.finishLng;
      }
    
      const updatedTask = await TaskService.update(taskForUpdate, transaction);

      
      res.json(updatedTask);
    });
  }

  static async complete(req: Request, res: AccountResponse) {
    const taskCompleteDao = req.body as TaskCompleteDao;
    await dataSource.transaction(async (transaction: EntityManager) => {
      const taskForUpdate = await TaskService.findForUpdate(
        taskCompleteDao.taskId,
        transaction
      );
      if (
        taskCompleteDao.description &&
        taskCompleteDao.description.length > 0
      ) {
        taskForUpdate.description = taskCompleteDao.description;
      }

      taskForUpdate.status = TaskStatus.COMPLETE;
      taskForUpdate.finishedAt = new Date(taskCompleteDao.finishedAt);
      taskForUpdate.startedAt = new Date(taskCompleteDao.startedAt);
      taskForUpdate.finishLat = taskCompleteDao.finishLat;
      taskForUpdate.finishLng = taskCompleteDao.finishLng;
      const updatedTask = await TaskService.update(taskForUpdate, transaction);
      res.json(updatedTask);
    });
  }

  static async history(req: Request, res: AccountResponse) {
    const account = res.locals.account;
    const taskHistoryDao = req.body as TaskHistoryDao;
    const { page, limit } = req.body as { page?: number; limit?: number };

    const tasks = await TaskService.history(taskHistoryDao, account, { page, limit });
    res.json(tasks);
  }

  static async delete(req: Request, res: AccountResponse) {
    const { taskId } = req.body as { taskId: number };
    await dataSource.transaction(async (transaction: EntityManager) => {
      await TaskService.delete(taskId, transaction);
    });
    res.json("ok");
  }

  static async updateFull(req: Request, res: AccountResponse) {
    const taskDao = req.body as TaskDao;
    const account = res.locals.account;
    await dataSource.transaction(async (transaction: EntityManager) => {
      await TaskService.delete(taskDao.id, transaction);
      const task = await TaskService.updateFull(taskDao, account, transaction);
      res.json(task);
    });
  }

  static async notes(req: Request, res: AccountResponse) {
    const account = res.locals.account;
    const taskNoteDao = req.body as TaskNoteDao;
    if (account.role === ROLES.DEALER) {
      taskNoteDao.dealerId = account.dealerId;
    }

    const notes = await TaskService.findNotes(account, taskNoteDao);
    res.json(notes);
  }
}
