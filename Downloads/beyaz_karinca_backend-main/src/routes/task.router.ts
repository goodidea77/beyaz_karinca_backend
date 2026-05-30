/* eslint-disable @typescript-eslint/no-unsafe-call */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
// Packages
import { Router } from "express";
import { SessionHandler } from "../middleware/session-handler";
import { AsyncWrapper } from "../middleware/async-handler";
import { TaskController } from "../controllers/task.controller";
import { AdminOnly, AdminOrDealer } from "../middleware/role-handler";

export const TaskRouter = Router();

TaskRouter.post(
  "/check",
  [SessionHandler],
  AsyncWrapper(TaskController.checkOngoing)
);

TaskRouter.post("/start", [SessionHandler], AsyncWrapper(TaskController.start));

TaskRouter.post(
  "/images",
  [SessionHandler],
  AsyncWrapper(TaskController.uploadImages)
);

TaskRouter.post(
  "/availability",
  [SessionHandler],
  AsyncWrapper(TaskController.availability)
);

TaskRouter.post(
  "/complete",
  [SessionHandler],
  AsyncWrapper(TaskController.complete)
);

TaskRouter.post(
  "/history",
  [SessionHandler],
  AsyncWrapper(TaskController.history)
);

TaskRouter.post(
  "/delete",
  [SessionHandler, AdminOnly],
  AsyncWrapper(TaskController.delete)
);

TaskRouter.post(
  "/update",
  [SessionHandler, AdminOrDealer],
  AsyncWrapper(TaskController.updateFull)
);

TaskRouter.post("/notes", [SessionHandler, AdminOrDealer], AsyncWrapper(TaskController.notes));
