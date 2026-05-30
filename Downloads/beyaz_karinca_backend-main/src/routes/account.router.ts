/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
// Packages
import { Router } from "express";
import { AccountController } from "../controllers/account.controller";
import { SessionHandler } from "../middleware/session-handler";
import { AsyncWrapper } from "../middleware/async-handler";
import { signInValidation, signUpValidation, accountUpdateValidation } from "../middleware/validation.middleware";

export const AccountRouter = Router();

AccountRouter.post(
  "/update",
  [SessionHandler, accountUpdateValidation],
  AsyncWrapper(AccountController.update)
);

AccountRouter.get("/", [SessionHandler], AsyncWrapper(AccountController.info));

AccountRouter.post("/signin", [signInValidation], AsyncWrapper(AccountController.signIn));

AccountRouter.post(
  "/signup",
  [SessionHandler, signUpValidation],
  AsyncWrapper(AccountController.signUp)
);

AccountRouter.post(
  "/getAll",
  [SessionHandler],
  AsyncWrapper(AccountController.getAll)
);

AccountRouter.post(
  "/getAllPersonnel",
  [SessionHandler],
  AsyncWrapper(AccountController.getAllPersonnel)
);

AccountRouter.post(
  "/get",
  [SessionHandler],
  AsyncWrapper(AccountController.get)
);

AccountRouter.post(
  "/delete",
  [SessionHandler],
  AsyncWrapper(AccountController.delete)
);

AccountRouter.post(
  "/cities",
  [SessionHandler],
  AsyncWrapper(AccountController.cities)
);
