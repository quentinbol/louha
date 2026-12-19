// Timestamps in the data are French local times stored without zone: keep them as-is.
process.env.TZ = "UTC";

import { app } from "./app";
import { env } from "./config/env";
import { AppDataSource } from "./database/data-source";
import { startInboundSync, stopInboundSync } from "./modules/inbound/inbound.service";
import { startTeamsSync, stopTeamsSync } from "./modules/inbound/teams.service";
import { startJobs, stopJobs } from "./modules/jobs";
import { startOutgoingQueue, stopOutgoingQueue } from "./modules/outbound/outgoing.service";

await AppDataSource.initialize();

app.listen({ hostname: "0.0.0.0", port: env.PORT });
console.log(`API listening on http://${app.server?.hostname}:${app.server?.port}`);

startInboundSync();
startTeamsSync();
await startJobs();
startOutgoingQueue();

const shutdown = async () => {
  stopInboundSync();
  stopTeamsSync();
  stopJobs();
  stopOutgoingQueue();
  await app.stop();
  await AppDataSource.destroy();
  process.exit(0);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
