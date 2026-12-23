import { Capability, hasCapability } from "@flowmate/contracts";
import { NextFunction, Request, Response } from "express";
import { AppError } from "./errorHandler.js";

export function requireCapability(capability: Capability) {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.tenant) {
      next(new AppError(404, 'WORKSPACE_NOT_FOUND', 'Workspace not found.'));
      return;
    }


    const { role, capabilities } = req.tenant.membership;
    if (!hasCapability(role, capabilities, capability)) {
      next(new AppError(403, 'FORBIDDEN', 'You do not have permission for this action.'));
      return;
    }

    next();;
  }
}