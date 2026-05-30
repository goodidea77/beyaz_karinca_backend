/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-return */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
import { EntityManager, Not } from "typeorm";
import { dataSource } from "../config/app-data-source";
import { PaginationParams, parsePagination } from "../types/pagination.types";
import { Account, ROLES } from "../models/Account";
import {
  TaskDao,
  TaskHistoryDao,
  TaskNoteDao,
  TaskStartDao,
  TaskStatus,
  TaskVisitationDao,
} from "../types/task.types";
import { ProductPlaceTask } from "../models/ProductPlaceTask";
import { Image } from "../models/Image";
import { ProductService } from "./product.service";
import { Task } from "../models/Task";

export interface TaskResponse {
  id: number;
  status: string;
  startedAt: Date;
  finishedAt: Date;
  dealer: {
    id: number;
    name: string;
  };
  account: {
    id: number;
    name: string;
    surname: string;
    username: string;
  };
  place: {
    id: number;
    name: string;
    city: string;
    town: string;
    category: string;
  };
  images?: ImageResponse[];
  products?: ProductResponse[];
}

export interface ImageResponse {
  type: string;
  images: ImageDetailsResponse[];
}

export interface ImageDetailsResponse {
  id: number;
  imagePath: string;
}

export interface ProductResponse {
  id: number;
  name: string;
  shortName: string;
  barcode: string;
  categories: string;
  isAvailable: boolean;
  inStock: boolean;
  openSale: boolean;
}

export class TaskService {
  static async checkActiveTask(account: Account) {
    return await dataSource.getRepository(Task).find({
      where: {
        accountId: account.id,
        status: Not(TaskStatus.COMPLETE),
      },
      relations: ["images"],
    });
  }

  static async getLastOneWithProductsByPlace(
    placeId: number,
    dealerId: number
  ) {
    const lastTask = await dataSource.getRepository(Task).findOne({
      where: {
        placeId: placeId,
        status: TaskStatus.COMPLETE,
      },
      order: { finishedAt: "DESC" },
    });

    if (!lastTask) {
      return null;
    }

    const lastTaskProducts = await dataSource
      .getRepository(ProductPlaceTask)
      .createQueryBuilder("ppt")
      .innerJoinAndSelect("ppt.task", "task")
      .innerJoinAndSelect("ppt.productPlace", "productPlace")
      .innerJoinAndSelect("productPlace.product", "product")
      .where("ppt.taskId = :taskId", { taskId: lastTask.id })
      .andWhere("task.dealerId = :dealerId", { dealerId })
      .getMany();

    return lastTaskProducts;
  }

  static async initiate(
    taskStartDao: TaskStartDao,
    account: Account
  ): Promise<Task> {
    return await dataSource.getRepository(Task).save({
      accountId: account.id,
      placeId: taskStartDao.placeId,
      dealerId: taskStartDao.brandId,
      startedAt: new Date(taskStartDao.startedAt),
      status: TaskStatus.INITIAL,
      startLat: taskStartDao.startLat,
      startLng: taskStartDao.startLng,
    });
  }

  static async findForUpdate(
    id: number,
    transaction: EntityManager
  ): Promise<Task> {
    const task = await transaction
      .getRepository(Task)
      .findOneOrFail({ where: { id }, lock: { mode: "pessimistic_read" } });
    return task;
  }

  static async findNotes(
    account: Account,
    taskNoteDao: TaskNoteDao
  ): Promise<Task[]> {
    const query = dataSource.createQueryBuilder(Task, "TSK");
    query.innerJoinAndSelect("TSK.place", "place");
    query.innerJoinAndSelect("TSK.account", "account");
    query.andWhere("TSK.status = :status", {
      status: TaskStatus.COMPLETE,
    });
    query.andWhere("TSK.description IS NOT NULL");

    if (taskNoteDao.dealerId) {
      query.andWhere("TSK.dealerId = :dealerId", {
        dealerId: taskNoteDao.dealerId,
      });
    }

    if (taskNoteDao.cityId) {
      query.andWhere("place.cityId = :cityId", {
        cityId: taskNoteDao.cityId,
      });
    }

    if (taskNoteDao.placeId) {
      query.andWhere("place.id = :placeId", {
        placeId: taskNoteDao.placeId,
      });
    }

    if (taskNoteDao.categoryId) {
      query.andWhere("place.categoryId = :categoryId", {
        categoryId: taskNoteDao.categoryId,
      });
    }

    if (taskNoteDao.categoryName) {
      query.innerJoin("place.category", "category");
      query.andWhere("category.name = :categoryName", {
        categoryName: taskNoteDao.categoryName,
      });
    }

    if (taskNoteDao.startDate && taskNoteDao.endDate) {
      query.andWhere("TSK.createdAt BETWEEN :startDate AND :endDate", {
        startDate: taskNoteDao.startDate,
        endDate: taskNoteDao.endDate,
      });
    } else if (taskNoteDao.startDate) {
      query.andWhere("TSK.createdAt >= :startDate", {
        startDate: taskNoteDao.startDate,
      });
    } else if (taskNoteDao.endDate) {
      query.andWhere("TSK.createdAt <= :endDate", {
        endDate: taskNoteDao.endDate,
      });
    }

    query.orderBy("TSK.finishedAt", "DESC");

    return query.getMany();
  }

  static async delete(
    taskId: number,
    transaction: EntityManager
  ): Promise<void> {
    await transaction
      .createQueryBuilder()
      .softDelete()
      .from(ProductPlaceTask)
      .where("taskId = :taskId", { taskId: taskId })
      .execute();
    await transaction
      .createQueryBuilder()
      .softDelete()
      .from(Task)
      .where("id = :taskId", { taskId: taskId })
      .execute();
  }

  static async update(task: Task, transaction: EntityManager): Promise<Task> {
    return await transaction.save(task);
  }

  static async updateFull(
    taskDao: TaskDao,
    account: Account,
    transaction: EntityManager
  ): Promise<Task> {
    if (taskDao.description && taskDao.description.length === 0) {
      taskDao.description = undefined;
    }
    const task = await transaction.getRepository(Task).save({
      accountId: account.id,
      placeId: taskDao.place.id,
      status: taskDao.status,
      dealerId: taskDao.dealer.id == 0 ? undefined : taskDao.dealer.id,
      startedAt: new Date(taskDao.startedAt),
      finishedAt: new Date(taskDao.finishedAt),
      description: taskDao.description,
      startLat: taskDao.startLat,
      startLng: taskDao.startLng,
      finishLat: taskDao.finishLat,
      finishLng: taskDao.finishLng,
    });

    const imagePromises = taskDao.images.flatMap((image) => {
      return image.images.map((im) => {
        return transaction.getRepository(Image).save({
          accountId: account.id,
          taskId: task.id,
          imagePath: im.imagePath,
          type: image.type,
        });
      });
    });

    const productPromises = taskDao.products.map((product) => {
      return ProductService.createPlaceTask(
        {
          taskId: task.id,
          productPlaceId: taskDao.place.id,
          openSale: product.openSale,
          inStock: product.inStock,
          barcode: product.barcode,
          isAvailable: product.isAvailable,
          productId: product.id,
        },
        transaction
      );
    });

    const allPromises = [...imagePromises, ...productPromises];

    await Promise.all(allPromises);
    return task;
  }

  static async info(taskHistoryDao: TaskHistoryDao, account: Account) {
    const query = dataSource.createQueryBuilder(Task, "TSK");
    query.innerJoinAndSelect("TSK.account", "account");
    query.leftJoinAndSelect("TSK.place", "place");
    query.leftJoinAndSelect("place.city", "city");
    query.leftJoinAndSelect("place.town", "town");
    query.leftJoinAndSelect("TSK.images", "images");
    query.leftJoinAndSelect("TSK.productPlaceTask", "productPlaceTask");
    query.leftJoinAndSelect("productPlaceTask.productPlace", "productPlace");
    query.leftJoinAndSelect("productPlace.product", "product");
    query.leftJoinAndSelect("TSK.dealer", "dealer");
    if (taskHistoryDao.startDate && taskHistoryDao.endDate) {
      query.andWhere("TSK.createdAt BETWEEN :startDate AND :endDate", {
        startDate: taskHistoryDao.startDate,
        endDate: taskHistoryDao.endDate,
      });
    } else if (taskHistoryDao.startDate) {
      query.andWhere("TSK.createdAt >= :startDate", {
        startDate: taskHistoryDao.startDate,
      });
    } else if (taskHistoryDao.endDate) {
      query.andWhere("TSK.createdAt <= :endDate", {
        endDate: taskHistoryDao.endDate,
      });
    }

    if (taskHistoryDao.placeId) {
      query.andWhere("TSK.placeId = :placeId", {
        placeId: taskHistoryDao.placeId,
      });
    }

    if (account.role != ROLES.ADMIN) {
      query.andWhere("TSK.accountId = :accountId", {
        accountId: account.id,
      });
    }

    if (taskHistoryDao.taskId) {
      query.andWhere("TSK.id = :id", {
        id: taskHistoryDao.taskId,
      });
    }

    const data = await query.getMany();

    return data.map((d) => {
      let dealer = { id: 0, name: "" };
      if (d.dealer) {
        dealer = d.dealer;
      }
      return {
        id: d.id,
        status: d.status,
        startedAt: d.startedAt,
        finishedAt: d.finishedAt,
        description: d.description,
        startLat: d.startLat,
        startLng: d.startLng,
        finishLat: d.finishLat,
        finishLng: d.finishLng,
        dealer: {
          id: dealer.id,
          name: dealer.name,
        },
        account: {
          id: d.account.id,
          name: d.account.name,
          surname: d.account.surname,
          username: d.account.username,
        },
        place: {
          id: d.place.id,
          name: d.place.name,
          city: d.place.city.name,
          town: d.place.town.name,
        },
        images: d.images.reduce((acc: any[], image) => {
          const existingType = acc.find((item) => item.type === image.type);
          if (existingType) {
            existingType.images.push({
              id: image.id,
              imagePath: image.imagePath,
            });
          } else {
            acc.push({
              type: image.type,
              images: [
                {
                  id: image.id,
                  imagePath: image.imagePath,
                },
              ],
            });
          }
          return acc;
        }, []),
        products: d.productPlaceTask.map((p) => {
          return {
            id: p.productPlace.product.id,
            name: p.productPlace.product.name,
            shortName: p.productPlace.product.shortName,
            barcode: p.productPlace.product.barcode,
            isAvailable: p.isAvailable,
            inStock: p.inStock,
            openSale: p.openSale,
          };
        }),
      };
    });
  }

  static async history(
    taskHistoryDao: TaskHistoryDao,
    account: Account,
    pagination?: PaginationParams
  ): Promise<{ data: any[]; total: number; page: number; limit: number; totalPages: number }> {
    const { skip, take, page, limit } = parsePagination(pagination ?? {});
    let additionalFilters = ` AND TSK.created_at >= DATE_SUB(NOW(), INTERVAL 3 MONTH) AND TSK.status = 'COMPLETE' AND TSK.deleted_at IS NULL`;

    if (taskHistoryDao.startDate && taskHistoryDao.endDate) {
      additionalFilters += ` AND TSK.created_at BETWEEN '${new Date(taskHistoryDao.startDate).toISOString()}' AND '${new Date(taskHistoryDao.endDate).toISOString()}' `;
    } else if (taskHistoryDao.startDate) {
      additionalFilters += ` AND TSK.created_at >= '${new Date(taskHistoryDao.startDate).toISOString()}' `;
    } else if (taskHistoryDao.endDate) {
      additionalFilters += ` AND TSK.created_at <= '${new Date(taskHistoryDao.endDate).toISOString()}' `;
    }

    if (taskHistoryDao.taskId) {
      additionalFilters += ` AND TSK.id = ${taskHistoryDao.taskId} `;
    }

    if (taskHistoryDao.placeId) {
      additionalFilters += ` AND TSK.place_id = ${taskHistoryDao.placeId} `;
    }

    if (account.role === ROLES.PERSONNEL) {
      additionalFilters += ` AND TSK.account_id = ${account.id} `;
    } else if (account.role === ROLES.DEALER) {
      additionalFilters += ` AND TSK.dealer_id = ${account.dealerId} `;
    }

    const countQuery = `
      SELECT COUNT(*) as total
      FROM tasks TSK
      INNER JOIN accounts account ON TSK.account_id = account.id
      INNER JOIN places place ON TSK.place_id = place.id AND place.deleted_at IS NULL
      INNER JOIN categories category ON place.category_id = category.id
      INNER JOIN city city ON place.city_id = city.id
      INNER JOIN town town ON place.town_id = town.id
      LEFT JOIN dealers dealer ON TSK.dealer_id = dealer.id AND dealer.deleted_at IS NULL
      WHERE 1=1 ${additionalFilters}
    `;
    const countResult = await dataSource.manager.query(countQuery);
    const total = Number(countResult[0]?.total ?? 0);

    const rawQuery = `
      SELECT CAST(JSON_OBJECT(
    'id', TSK.id,
    'status', CASE
                WHEN TSK.status = 'COMPLETE' THEN 'Tamamlandı'
                ELSE 'Devam Ediyor'
              END,
    'startedAt', TSK.started_at,
    'finishedAt', TSK.finished_at,
    'description', TSK.description,
    'startLat', TSK.start_lat,
    'startLng', TSK.start_lng,
    'finishLat', TSK.finish_lat,
    'finishLng', TSK.finish_lng,
    'dealer', IFNULL(
                 JSON_OBJECT('id', dealer.id, 'name', dealer.name),
                 JSON_OBJECT('id', 0, 'name', '')
             ),
    'account', JSON_OBJECT(
                'id', account.id,
                'name', account.name,
                'surname', account.surname,
                'username', account.username
               ),
    'place', JSON_OBJECT(
                'id', place.id,
                'name', place.name,
                'city', city.name,
                'town', town.name,
                'category', category.name
             ),
    'images', (
        SELECT JSON_ARRAYAGG(
                   JSON_OBJECT(
                       'type', img_type,
                       'images', img_array
                   )
               )
        FROM (
            SELECT i.type AS img_type,
                   JSON_ARRAYAGG(JSON_OBJECT('id', i.id, 'imagePath', i.image_path)) AS img_array
            FROM images i
            WHERE i.task_id = TSK.id
            GROUP BY i.type
        ) AS grouped_images
    ),
    'products', (
        SELECT JSON_ARRAYAGG(
                   JSON_OBJECT(
                       'id', prod.id,
                       'name', prod.name,
                       'shortName', prod.short_name,
                       'barcode', prod.barcode,
                       'isAvailable', ppt.is_available,
                       'inStock', ppt.in_stock,
                       'openSale', ppt.open_sale,
                       'categories', prod.categories
                   )
               )
        FROM product_place_tasks ppt
        INNER JOIN product_places pp ON ppt.product_place_id = pp.id AND pp.deleted_at IS NULL
        INNER JOIN products prod ON pp.product_id = prod.id AND prod.deleted_at IS NULL
        WHERE ppt.task_id = TSK.id AND ppt.deleted_at IS NULL
    )
) AS JSON) AS task
FROM tasks TSK
INNER JOIN accounts account ON TSK.account_id = account.id
INNER JOIN places place ON TSK.place_id = place.id AND place.deleted_at IS NULL
INNER JOIN categories category ON place.category_id = category.id
INNER JOIN city city ON place.city_id = city.id
INNER JOIN town town ON place.town_id = town.id
LEFT JOIN dealers dealer ON TSK.dealer_id = dealer.id AND dealer.deleted_at IS NULL
      WHERE 1=1 ${additionalFilters}
      ORDER BY TSK.created_at DESC
      LIMIT ${take} OFFSET ${skip};
    `;

    const rawData = await dataSource.manager.query(rawQuery);
    const data = rawData.map((row: any) => row.task);

    return { data, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  static async visitation(
    taskVisitationDao: TaskVisitationDao
  ): Promise<any[]> {
    let additionalFilters = ` AND TSK.created_at >= DATE_SUB(NOW(), INTERVAL 3 MONTH) AND TSK.deleted_at IS NULL `;

    if (taskVisitationDao.startDate && taskVisitationDao.endDate) {
      additionalFilters += ` AND TSK.created_at BETWEEN '${new Date(taskVisitationDao.startDate).toISOString()}' AND '${new Date(taskVisitationDao.endDate).toISOString()}' `;
    } else if (taskVisitationDao.startDate) {
      additionalFilters += ` AND TSK.created_at >= '${new Date(taskVisitationDao.startDate).toISOString()}' `;
    } else if (taskVisitationDao.endDate) {
      additionalFilters += ` AND TSK.created_at <= '${new Date(taskVisitationDao.endDate).toISOString()}' `;
    }

    if (taskVisitationDao.accountId) {
      additionalFilters += ` AND TSK.account_id = ${taskVisitationDao.accountId} `;
    }

    if (taskVisitationDao.dealerId) {
      additionalFilters += ` AND TSK.dealer_id = ${taskVisitationDao.dealerId} `;
    }

    if (taskVisitationDao.status === "COMPLETED") {
      additionalFilters += ` AND TSK.status = '${TaskStatus.COMPLETE}' `;
    }

    if (taskVisitationDao.status === "NOT_COMPLETED") {
      additionalFilters += ` AND TSK.status != '${TaskStatus.COMPLETE}' `;
    }

    if (taskVisitationDao.categoryId) {
      additionalFilters += ` AND place.category_id = ${taskVisitationDao.categoryId} `;
    }

    const rawQuery = `
   SELECT CAST(JSON_OBJECT(
        'id', TSK.id,
'status',
        CASE
            WHEN TSK.status = 'COMPLETE' THEN 'Tamamlandı'
            ELSE 'Devam Ediyor'
        END,
        'note', TSK.description,
        'startedAt', TSK.started_at,
        'finishedAt', TSK.finished_at,
        'startLat', TSK.start_lat,
        'startLng', TSK.start_lng,
        'finishLat', TSK.finish_lat,
        'finishLng', TSK.finish_lng,
        'images', (
                    SELECT
                        JSON_ARRAYAGG(
                            JSON_OBJECT(
                                'type', img_type,
                                'images', img_array
                            )
                        )
                    FROM (
                        SELECT
                            i.type AS img_type,
                            JSON_ARRAYAGG(JSON_OBJECT('id', i.id, 'imagePath', i.image_path)) AS img_array
                        FROM
                            images i
                        WHERE
                            i.task_id = TSK.id  -- Use TSK.id here
                        GROUP BY
                            i.type
                    ) AS grouped_images
                ),
        'availability', (
            SELECT COUNT(*)
            FROM product_place_tasks ppt
            WHERE ppt.task_id = TSK.id AND ppt.deleted_at IS NULL AND (ppt.in_stock = 1 AND ppt.open_sale = 1)
        ),
        'notAvailability', (
          SELECT COUNT(*)
          FROM product_place_tasks ppt
          WHERE ppt.task_id = TSK.id
            AND ppt.deleted_at IS NULL
            AND ppt.in_stock = 0
            AND (
              (ppt.open_sale = 0 AND ppt.in_stock = 0)
              OR
              (ppt.open_sale = 1)
            )

        ),
        'dealer', IFNULL(JSON_OBJECT('id', dealer.id, 'name', dealer.name), JSON_OBJECT('id', 0, 'name', '')),
        'account', JSON_OBJECT(
            'id', account.id,
            'name', account.name,
            'surname', account.surname,
            'username', account.username
        ),
        'place', JSON_OBJECT(
            'id', place.id,
            'name', place.name,
            'city', city.name,
            'town', town.name,
            'category', categories.name
        )
      ) AS JSON) AS task
      FROM tasks TSK
      INNER JOIN accounts account ON TSK.account_id = account.id
      INNER JOIN places place ON TSK.place_id = place.id AND place.deleted_at IS NULL
      INNER JOIN beyaz_karinca.categories ON place.category_id = categories.id
      INNER JOIN city ON place.city_id = city.id
      INNER JOIN town ON place.town_id = town.id
      LEFT JOIN dealers dealer ON TSK.dealer_id = dealer.id AND dealer.deleted_at IS NULL
      WHERE 1=1 ${additionalFilters}
      ORDER BY TSK.created_at DESC;
    `;

    const rawData = await dataSource.manager.query(rawQuery);
    // Veritabanı native JSON desteği sağlıyorsa, 'task' alanı parse edilmeden doğrudan nesne olarak gelecektir.
    return rawData.map((row: any) => row.task);
  }
}
