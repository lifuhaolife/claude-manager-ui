import rateLimit from 'express-rate-limit'
import { Request, Response } from 'express'

/**
 * Rate limiting configuration for API endpoints
 * Prevents abuse and DoS attacks
 */

// General API rate limiter - 100 requests per 15 minutes per IP
export const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // Limit each IP to 100 requests per windowMs
  message: {
    error: 'Too many requests',
    message: 'Please try again later'
  },
  standardHeaders: true, // Return rate limit info in the `RateLimit-*` headers
  legacyHeaders: false, // Disable the `X-RateLimit-*` headers
  handler: (req: Request, res: Response) => {
    res.status(429).json({
      error: 'Too many requests',
      message: 'You have exceeded the rate limit. Please try again later.',
      retryAfter: 900
    })
  }
})

// Strict limiter for write operations - 20 requests per 15 minutes
export const writeLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: {
    error: 'Too many write operations',
    message: 'Please slow down your requests'
  },
  standardHeaders: true,
  legacyHeaders: false,
})

// Very strict limiter for export operations - 5 exports per hour
export const exportLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 5,
  message: {
    error: 'Export limit reached',
    message: 'You can only perform 5 exports per hour'
  },
  standardHeaders: true,
  legacyHeaders: false,
})

// Relaxed limiter for read operations - 200 requests per 15 minutes
export const readLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 200,
  standardHeaders: true,
  legacyHeaders: false,
})