/**
 * Global error handling middleware for Express
 */

import { Request, Response, NextFunction } from 'express'

export interface AppError extends Error {
  statusCode?: number
  status?: string
  isOperational?: boolean
}

/**
 * Custom error class for operational errors
 */
export class OperationalError extends Error implements AppError {
  statusCode: number
  status: string
  isOperational: boolean

  constructor(message: string, statusCode: number = 500) {
    super(message)
    this.statusCode = statusCode
    this.status = `${statusCode}`.startsWith('4') ? 'fail' : 'error'
    this.isOperational = true

    Error.captureStackTrace(this, this.constructor)
  }
}

/**
 * 404 Not Found error
 */
export class NotFoundError extends OperationalError {
  constructor(resource: string = 'Resource') {
    super(`${resource} not found`, 404)
  }
}

/**
 * 400 Bad Request error
 */
export class BadRequestError extends OperationalError {
  constructor(message: string = 'Invalid request') {
    super(message, 400)
  }
}

/**
 * Handles all errors in the application
 */
export function errorHandler(
  err: AppError,
  req: Request,
  res: Response,
  _next: NextFunction
) {
  err.statusCode = err.statusCode || 500
  err.status = err.status || 'error'

  // Log error
  console.error('Error:', {
    message: err.message,
    stack: err.stack,
    statusCode: err.statusCode,
    path: req.path,
    method: req.method,
  })

  // Operational, trusted error: send message to client
  if (err.isOperational) {
    res.status(err.statusCode).json({
      status: err.status,
      error: err.message,
    })
  } else {
    // Programming or other unknown error: don't leak error details
    console.error('UNEXPECTED ERROR:', err)
    res.status(500).json({
      status: 'error',
      error: 'Something went wrong',
    })
  }
}

/**
 * Catch async errors and pass to error handler
 */
export function catchAsync(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    fn(req, res, next).catch(next)
  }
}

/**
 * Handle unhandled routes
 */
export function handle404(req: Request, res: Response, next: NextFunction) {
  const err = new NotFoundError(`Route ${req.originalUrl}`)
  next(err)
}