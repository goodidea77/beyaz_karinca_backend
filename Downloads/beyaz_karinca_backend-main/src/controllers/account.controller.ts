import { EntityManager } from "typeorm";
import { dataSource } from "../config/app-data-source";
import { AccountService } from "../services/account.service";
import { Request, Response } from "express";
import { AccountException } from "../exceptions/account.exception";
import { generateJwt } from "../util/jwt.util";
import { hashCompare, hashPassword } from "../util/hash.util";
import { AccountResponse } from "../types/account.types";
import { ROLES } from "../models/Account";
import { LocationService } from "../services/location.service";

export interface AccountDao {
  id: number;
  name: string;
  surname: string;
  email: string;
  username: string;
  password: string;
  activeDirectoryUser: string;
  tags: object;
  forceChangePassword: boolean;
  forcePolicyPassword: boolean;
  mdmStatus: boolean;
  status: boolean;
  fieldPersonnelStatus: boolean;
  b2bStatus: boolean;
  dealerId: number;
  role: ROLES;
  titleId: number;
  cities: string;
  timezoneId: number;
}

export class AccountController {
  static async signIn(req: Request, res: Response) {
    const signInDao = req.body as {
      username: string;
      password: string;
      mobile: boolean;
    };
    const account = await AccountService.find({ username: signInDao.username });
    if (!account) {
      throw new AccountException("NOT_FOUND");
    }

    if (signInDao.mobile && account.role === ROLES.ADMIN) {
      throw new AccountException("NOT_FOUND");
    } else if (!signInDao.mobile && account.role === ROLES.PERSONNEL) {
      throw new AccountException("NOT_FOUND");
    }

    const passwordMatch = await hashCompare(
      signInDao.password,
      account.password
    );
    if (!passwordMatch) {
      throw new AccountException("PASSWORD_NOT_MATCH");
    }

    const jwt = generateJwt({
      account: account,
    });

    res.json({
      session: jwt,
      account: account,
    });
  }

  static async signUp(req: Request, res: Response) {
    const accountDao = req.body as AccountDao;

    await dataSource.transaction(async (transaction: EntityManager) => {
      const existEmail = await AccountService.find(
        {
          email: accountDao.email,
        },
        transaction
      );

      if (existEmail) {
        throw new AccountException("ALREADY_EXIST");
      }

      const existUsername = await AccountService.find(
        {
          username: accountDao.username,
        },
        transaction
      );

      if (existUsername) {
        throw new AccountException("ALREADY_EXIST");
      }

      accountDao.password = await hashPassword(accountDao.password);
      const account = await AccountService.create(accountDao, transaction);

      res.json({
        account,
      });
    });
  }

  static async update(req: Request, res: AccountResponse) {
    const accountDao = req.body as AccountDao;

    await dataSource.transaction(async (transaction: EntityManager) => {
      const existEmail = await AccountService.find(
        {
          email: accountDao.email,
        },
        transaction
      );

      if (existEmail && existEmail.id != accountDao.id) {
        throw new AccountException("ALREADY_EXIST");
      }

      const existUsername = await AccountService.find(
        {
          username: accountDao.username,
        },
        transaction
      );

      if (existUsername && existUsername.id != accountDao.id) {
        throw new AccountException("ALREADY_EXIST");
      }

      if (accountDao.password) {
        accountDao.password = await hashPassword(accountDao.password);
      }

      const accountForUpdate = await AccountService.findForUpdate(
        accountDao.id,
        transaction
      );

      const account = await AccountService.update(
        accountForUpdate,
        transaction,
        accountDao
      );
      res.json(AccountService.mapToDTO(account));
    });
  }

  static info(req: Request, res: AccountResponse) {
    const account = res.locals.account;
    res.json({
      account: AccountService.mapToDTO(account),
      token: req.headers.authorization,
    });
  }

  static async getAll(req: Request, res: AccountResponse) {
    const account = res.locals.account;
    const { page, limit } = req.body as { page?: number; limit?: number };
    const accounts = await AccountService.getAll(account, { page, limit });
    res.json(accounts);
  }

  static async getAllPersonnel(req: Request, res: AccountResponse) {
    const account = res.locals.account;
    const { page, limit } = req.body as { page?: number; limit?: number };
    const accounts = await AccountService.getAllPersonell(account, { page, limit });
    res.json(accounts);
  }

  static async get(req: Request, res: AccountResponse) {
    const { id } = req.body as { id: number };
    const accounts = await AccountService.get(id);
    res.json(accounts);
  }

  static async delete(req: Request, res: AccountResponse) {
    const { id } = req.body as { id: number };
    await AccountService.delete(id);
    res.json();
  }

  static async cities(req: Request, res: AccountResponse) {
    const account = res.locals.account;

    if (account.cities && account.cities.split) {
      const ids = account.cities.split(",");
      const cities = await LocationService.getCitiesWithIds(ids);

      return res.json(cities);
    }

    return res.json([]);
  }
}
