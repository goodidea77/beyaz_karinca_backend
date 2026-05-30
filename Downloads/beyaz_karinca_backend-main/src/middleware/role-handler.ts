import { Request, NextFunction } from "express";
import { AccountResponse } from "../types/account.types";
import { ROLES } from "../models/Account";
import { AccountException } from "../exceptions/account.exception";

export const requireRole = (...allowedRoles: ROLES[]) => {
  return (req: Request, res: AccountResponse, next: NextFunction): void => {
    const account = res.locals.account;
    if (!account || !allowedRoles.includes(account.role)) {
      return next(new AccountException("UNAUTHORIZED"));
    }
    next();
  };
};

export const AdminOnly = requireRole(ROLES.ADMIN);
export const AdminOrDealer = requireRole(ROLES.ADMIN, ROLES.DEALER);
export const PersonnelOnly = requireRole(ROLES.PERSONNEL);
