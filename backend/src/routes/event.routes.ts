import { Router } from "express";
import { EventController } from "../controllers/event.controller";
import { authenticate, requireAdmin } from "../middleware/auth.middleware";

/** Maps event URLs to controller methods. */
export function createEventRouter(controller: EventController): Router {
  const router = Router();
  // "/search" must come before any "/:id" route, or "search" would be read as an id.
  router.get("/search", authenticate, controller.search);
  router.get("/", authenticate, controller.list);
  router.post("/", authenticate, requireAdmin, controller.create);
  router.put("/:id", authenticate, requireAdmin, controller.update);
  router.post(
    "/:id/add-seats",
    authenticate,
    requireAdmin,
    controller.addSeats,
  );
  router.delete("/:id", authenticate, requireAdmin, controller.remove);
  return router;
}
