import { Router } from "express";
import { EventController } from "../controllers/event.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

/** Maps event URLs to controller methods. */
export function createEventRouter(controller: EventController): Router {
  const router = Router();
  router.post("/", authenticate, requireAdmin, controller.create);
  return router;
}
