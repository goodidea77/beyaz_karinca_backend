import { DataSource } from "typeorm";
import * as fs from "fs";

const sslCertPath = process.env.DB_SSL_CERT_PATH;
const sslConfig = sslCertPath && fs.existsSync(sslCertPath)
  ? { rejectUnauthorized: true, ca: fs.readFileSync(sslCertPath).toString() }
  : undefined;

export const dataSource = new DataSource({
  type: "mysql",
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  database: process.env.DB_DATABASE,
  username: process.env.DB_USERNAME,
  password: process.env.DB_PASSWORD || "",
  ssl: sslConfig,
  timezone: "Z",
  entities: ["dist/models/**/*.js"],
  subscribers: ["dist/subscriber/**/*.js"],
  migrations: ["dist/migrations/**/*.js"],
  logging: false,
  debug: false,
  synchronize: false,
  bigNumberStrings: false,
});
