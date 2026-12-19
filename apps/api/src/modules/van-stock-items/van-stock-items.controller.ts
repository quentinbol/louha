import { createResourceController } from "../../common/resource/resource.controller";
import { env } from "../../config/env";
import { VanStockItem } from "../../database/entities";

export const vanStockItemsController = createResourceController({
  path: "/van-stock-items",
  entity: VanStockItem,
  writable: !env.READ_ONLY_IMPORT, // imported from the legacy exports
});
