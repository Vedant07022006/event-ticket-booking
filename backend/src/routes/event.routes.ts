import { Router } from "express";
import { EventController } from "../controllers/event.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

/** Maps event URLs to controller methods. */
export function createEventRouter(controller: EventController): Router {
  const router = Router();
  router.get("/", authenticate, controller.list);
  router.post("/", authenticate, requireAdmin, controller.create);
  return router;
}
