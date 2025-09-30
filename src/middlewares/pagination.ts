import { Request, Response, NextFunction } from 'express';

// Extend Express Request type to include pagination
declare global {
  namespace Express {
    interface Request {
      pagination?: {
        page: number;
        limit: number;
        skip: number;
      };
    }
  }
}

type PaginatedResponse<T> = {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  data: T[];
};

const paginate = (req: Request, res: Response, next: NextFunction): void => {
  // Extract page and limit from query parameters, with defaults
  const page = parseInt(req.query.page as string) || 1;
  const limit = parseInt(req.query.limit as string) || 10;

  // Ensure page and limit are positive numbers
  if (page < 1 || limit < 1) {
    res.status(400).json({
      error: 'Page and limit must be positive integers',
    });
    return;
  }

  // Calculate skip value for database queries
  const skip = (page - 1) * limit;

  // Attach pagination info to the request object
  req.pagination = {
    page,
    limit,
    skip,
  };

  next();
};

export default paginate;
