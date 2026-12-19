import "reflect-metadata";
import { types } from "pg";
import { DataSource } from "typeorm";
import { env, isProduction } from "../config/env";
import { entities } from "./entities";
import { SnakeNamingStrategy } from "./naming-strategy";

// Return SQL DATE values as "YYYY-MM-DD" strings instead of local-time JS dates.
types.setTypeParser(types.builtins.DATE, (value) => value);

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
