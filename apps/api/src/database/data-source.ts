import "reflect-metadata";
import { DataSource } from "typeorm";
import { env, isProduction } from "../config/env";
import { entities } from "./entities";
import { SnakeNamingStrategy } from "./naming-strategy";

export const AppDataSource = new DataSource({
  type: "postgres",
  url: env.DATABASE_URL,
  entities,
  migrations: [`${import.meta.dir}/migrations/*.{ts,js}`],
  migrationsRun: true,
  synchronize: false,
  namingStrategy: new SnakeNamingStrategy(),
  logging: isProduction ? ["error"] : ["error", "warn", "migration"],
});
