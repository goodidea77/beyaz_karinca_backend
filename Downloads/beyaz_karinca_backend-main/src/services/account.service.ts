import { EntityManager, Not } from "typeorm";
import { dataSource } from "../config/app-data-source";
import { AccountParameters } from "../types/account.types";
import { Account, ROLES } from "../models/Account";
import { AccountDao } from "../controllers/account.controller";
import { PaginationParams, PaginatedResult, parsePagination } from "../types/pagination.types";
interface AccountDTO {
  id: number;
  name: string;
  surname: string;
  email: string;
  username: string;
  activeDirectoryUser: string | null;
  tags: object;
  forceChangePassword: boolean;
  forcePolicyPassword: boolean;
  mdmStatus: boolean;
  status: boolean;
  fieldPersonnelStatus: boolean;
  b2bStatus: boolean;
  cities: string;
  dealerId: number | null;
  titleId: number;
  timezoneId: number;
  role: ROLES;
  title: { id: number; name: string } | null;
  createdAt: Date;
  updatedAt: Date;
  profileImage : string;
  coverImage : string;
}
export class AccountService {
  static async find(
    parameters: AccountParameters,
    transaction?: EntityManager
  ): Promise<Account> {
    let query;
    if (transaction) {
      query = transaction.createQueryBuilder(Account, "ACC");
    } else {
      query = dataSource.createQueryBuilder(Account, "ACC");
    }

    query.leftJoinAndSelect("ACC.dealer", "dealer");

    if (parameters.id) {
      query.orWhere("ACC.id = :id", {
        id: parameters.id,
      });
    }

    if (parameters.username) {
      query.orWhere("ACC.username = :username", {
        username: parameters.username,
      });
    }

    if (parameters.email) {
      query.orWhere("ACC.email = :email", {
        email: parameters.email,
      });
    }

    const account = (await query.getOne()) as Account;
    return account;
  }

  static async findForUpdate(
    id: number,
    transaction: EntityManager
  ): Promise<Account> {
    const account = await transaction
      .getRepository(Account)
      .findOneOrFail({ where: { id }, lock: { mode: "pessimistic_read" } });
    return account;
  }

  static async update(
    account: Account,
    transaction: EntityManager,
    dao?: AccountDao
  ): Promise<Account> {
    if (dao) {
      Object.assign(account, dao);
    }
    return await transaction.save(account);
  }

  static async create(
    accountDao: AccountDao,
    transaction: EntityManager
  ): Promise<Account> {
    return await transaction.getRepository(Account).save(accountDao);
  }

  static async getAll(account: Account, pagination?: PaginationParams): Promise<PaginatedResult<AccountDTO>> {
    const { skip, take, page, limit } = parsePagination(pagination ?? {});
    const where = account.role === ROLES.ADMIN
      ? { id: Not(account.id) }
      : { role: ROLES.PERSONNEL };

    const [accounts, total] = await dataSource.getRepository(Account).findAndCount({
      where,
      relations: ["title"],
      skip,
      take,
      order: { createdAt: "DESC" },
    });

    return {
      data: accounts.map(this.mapToDTO),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async getAllPersonell(account: Account, pagination?: PaginationParams): Promise<PaginatedResult<AccountDTO>> {
    const { skip, take, page, limit } = parsePagination(pagination ?? {});

    const [personnel, total] = await dataSource.getRepository(Account).findAndCount({
      where: {
        id: Not(account.id),
        role: ROLES.PERSONNEL,
      },
      relations: ["title"],
      skip,
      take,
      order: { createdAt: "DESC" },
    });

    return {
      data: personnel.map(this.mapToDTO),
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  static async get(id: number): Promise<AccountDTO> {
    const account = await dataSource.getRepository(Account).findOneOrFail({
      where: {
        id: id,
      },
    });
    return this.mapToDTO(account);
  }

  static async delete(id: number): Promise<void> {
    await dataSource.getRepository(Account).softDelete({
      id,
    });
  }

  static mapToDTO(account: Account): AccountDTO {
    return {
      id: account.id,
      name: account.name,
      surname: account.surname,
      email: account.email,
      username: account.username,
      activeDirectoryUser: account.activeDirectoryUser,
      tags: account.tags,
      forceChangePassword: account.forceChangePassword,
      forcePolicyPassword: account.forcePolicyPassword,
      mdmStatus: account.mdmStatus,
      status: account.status,
      fieldPersonnelStatus: account.fieldPersonnelStatus,
      b2bStatus: account.b2bStatus,
      cities: account.cities,
      dealerId: account.dealerId,
      titleId: account.titleId,
      timezoneId: account.timezoneId,
      role: account.role,
      title: account.title
        ? { id: account.title.id, name: account.title.name }
        : null,
      createdAt: account.createdAt,
      updatedAt: account.updatedAt,
      profileImage: account.profileImage,
      coverImage : account.coverImage
    };
  }
}
