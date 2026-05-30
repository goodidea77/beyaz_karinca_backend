/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-call */
// Packages
import "reflect-metadata";
import Express from "express";
import { json as JSONBodyParser, urlencoded as UrlEncoded } from "body-parser";
import Cors from "cors";
import { createServer } from "http";
import * as path from "path";

// Utility
import config from "./config";
import { dataSource } from "./config/app-data-source";

// Error Handlers
import { errorHandler } from "./middleware/error-handler";

// Routers
import { AccountRouter } from "./routes/account.router";
import { InfoRouter } from "./routes/info.router";
import { DealerRouter } from "./routes/dealer.router";
import { TimezoneRouter } from "./routes/timezone.router";
import { TitleRouter } from "./routes/title.router";
import { HierarchyRouter } from "./routes/hierarchy.router";
import { CategoryRouter } from "./routes/category.router";
import { LocationRouter } from "./routes/Location.router";
import { TaskRouter } from "./routes/task.router";
import { ProductRouter } from "./routes/product.router";
import { ReportRouter } from "./routes/report.router";
import ImageRouter from "./routes/image.router";
import { LogRouter } from "./routes/log.router";

void dataSource
  .initialize()
  .then(() => {
    console.log("Data Source has been initialized!");
  })
  .catch((err) => {
    console.error("Error during Data Source initialization:");
    console.error(`Message: ${err.message}`);
    console.error(`Stack: ${err.stack}`);
    console.error(`Full Error: ${JSON.stringify(err, null, 2)}`);
  });


const app = Express();

app.use(Cors({
  origin: config.frontEndURL,
  credentials: true,
}));
app.use(JSONBodyParser({ limit: "10mb" }));
app.use(UrlEncoded({ extended: false }));
app.use(Express.static(path.join(__dirname, "../public")));

app.use(InfoRouter);
app.use("/api/v1/accounts", AccountRouter);
app.use("/api/v1/dealers", DealerRouter);
app.use("/api/v1/timezone", TimezoneRouter);
app.use("/api/v1/titles", TitleRouter);
app.use("/api/v1/hierarchy", HierarchyRouter);
app.use("/api/v1/category", CategoryRouter);
app.use("/api/v1/locations", LocationRouter);
app.use("/api/v1/tasks", TaskRouter);
app.use("/api/v1/products", ProductRouter);
app.use("/api/v1/reports", ReportRouter);
app.use("/api/v1/images", ImageRouter);
app.use("/api/v1/logs", LogRouter);
app.use(errorHandler);

const httpServer = createServer(app);

// Run Server
httpServer.listen(config.port, () => {
  console.log(`Server listening on port ${config.port}`);
});
