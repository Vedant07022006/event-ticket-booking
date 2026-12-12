import { Router } from "express";
import { AuthController } from "../controllers/auth.controller";

/** Maps auth URLs to controller methods. */
export function createAuthRouter(controller: AuthController): Router {
  const router = Router();
  router.post("/register", controller.register);
  router.post("/login", controller.login);
  return router;
}
