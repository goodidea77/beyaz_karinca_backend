/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
// Packages
import { Router } from "express";
import { SessionHandler } from "../middleware/session-handler";
import { AsyncWrapper } from "../middleware/async-handler";
import { DealerController } from "../controllers/dealer.controller";
import { AdminOnly } from "../middleware/role-handler";

export const DealerRouter = Router();

DealerRouter.post("/create", [SessionHandler, AdminOnly], AsyncWrapper(DealerController.create));

DealerRouter.post("/update", [SessionHandler, AdminOnly], AsyncWrapper(DealerController.update));

DealerRouter.post(
  "/getAll",
  [SessionHandler],
  AsyncWrapper(DealerController.getAll)
);

DealerRouter.post("/get", [SessionHandler], AsyncWrapper(DealerController.get));

DealerRouter.post("/delete", [SessionHandler, AdminOnly], AsyncWrapper(DealerController.delete));


