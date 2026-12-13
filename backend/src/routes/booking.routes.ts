import { Router } from "express";
import { BookingController } from "../controllers/booking.controller";
import { authenticate } from "../middleware/auth.middleware";

/** Maps booking URLs to controller methods. */
export function createBookingRouter(controller: BookingController): Router {
  const router = Router();
  router.post("/events/:id/book", authenticate, controller.book);
  router.get("/bookings/me", authenticate, controller.listMine);
  router.post("/bookings/:id/cancel", authenticate, controller.cancel);
  return router;
}
