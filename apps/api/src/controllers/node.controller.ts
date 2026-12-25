import { NextFunction, Request, Response } from 'express';
import {
  getBuiltInNodeDefinition,
  listNodeDefinitionDtos,
  toNodeDefinitionDto,
} from '@flowmate/nodes';
import { AppError } from '../middleware/errorHandler.js';

export class NodeController {
  list = (_req: Request, res: Response): void => {
    res.status(200).json({
      data: listNodeDefinitionDtos(),
      meta: { requestId: _req.requestId },
    });
  };

  getOne = (req: Request, res: Response, next: NextFunction): void => {
    const type = typeof req.params.type === 'string' ? req.params.type : '';
    const def = getBuiltInNodeDefinition(type);
    if (!def) {
      next(new AppError(404, 'NODE_TYPE_NOT_FOUND', `Unknown node type "${type}".`));
      return;
    }
    res.status(200).json({
      data: toNodeDefinitionDto(def),
      meta: { requestId: req.requestId },
    });
  };
}
