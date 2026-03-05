import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { logger } from '../utils/logger';
import { ApiResponse } from '../types';

// Extend Request interface to include user
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        email: string;
        role: 'admin' | 'agent' | 'user';
        permissions: string[];
      };
    }
  }
}

/**
 * JWT Authentication Middleware
 * Verifies JWT token and adds user info to request
 */
export const authenticateToken = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1]; // Bearer TOKEN

    if (!token) {
      const response: ApiResponse = {
        success: false,
        error: 'Access token is required',
        timestamp: new Date().toISOString()
      };
      return res.status(401).json(response);
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      logger.error('❌ JWT_SECRET environment variable is not set');
      const response: ApiResponse = {
        success: false,
        error: 'Server configuration error',
        timestamp: new Date().toISOString()
      };
      return res.status(500).json(response);
    }

    jwt.verify(token, jwtSecret, (err: any, decoded: any) => {
      if (err) {
        logger.warn('⚠️ Invalid or expired token:', err.message);
        const response: ApiResponse = {
          success: false,
          error: 'Invalid or expired token',
          timestamp: new Date().toISOString()
        };
        return res.status(403).json(response);
      }

      // Add user info to request
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role || 'user',
        permissions: decoded.permissions || []
      };

      logger.info(`✅ User authenticated: ${req.user.email} (${req.user.role})`);
      next();
    });
  } catch (error) {
    logger.error('❌ Authentication error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Authentication failed',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
};

/**
 * Optional Authentication Middleware
 * Adds user info to request if token is provided, but doesn't require it
 */
export const optionalAuth = (req: Request, res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers['authorization'];
    const token = authHeader && authHeader.split(' ')[1];

    if (!token) {
      // No token provided, continue without authentication
      return next();
    }

    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      logger.error('❌ JWT_SECRET environment variable is not set');
      return next(); // Continue without authentication
    }

    jwt.verify(token, jwtSecret, (err: any, decoded: any) => {
      if (err) {
        logger.warn('⚠️ Invalid token in optional auth:', err.message);
        return next(); // Continue without authentication
      }

      // Add user info to request
      req.user = {
        id: decoded.id,
        email: decoded.email,
        role: decoded.role || 'user',
        permissions: decoded.permissions || []
      };

      logger.info(`✅ Optional auth - User: ${req.user.email} (${req.user.role})`);
      next();
    });
  } catch (error) {
    logger.error('❌ Optional authentication error:', error);
    next(); // Continue without authentication
  }
};

/**
 * Role-based Authorization Middleware
 * Requires specific roles to access the endpoint
 */
export const requireRole = (...roles: Array<'admin' | 'agent' | 'user'>) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        const response: ApiResponse = {
          success: false,
          error: 'Authentication required',
          timestamp: new Date().toISOString()
        };
        return res.status(401).json(response);
      }

      if (!roles.includes(req.user.role)) {
        logger.warn(`⚠️ Access denied for user ${req.user.email} with role ${req.user.role}. Required roles: ${roles.join(', ')}`);
        const response: ApiResponse = {
          success: false,
          error: 'Insufficient permissions',
          timestamp: new Date().toISOString()
        };
        return res.status(403).json(response);
      }

      logger.info(`✅ Role authorization passed for ${req.user.email} (${req.user.role})`);
      next();
    } catch (error) {
      logger.error('❌ Role authorization error:', error);
      const response: ApiResponse = {
        success: false,
        error: 'Authorization failed',
        timestamp: new Date().toISOString()
      };
      res.status(500).json(response);
    }
  };
};

/**
 * Permission-based Authorization Middleware
 * Requires specific permissions to access the endpoint
 */
export const requirePermission = (...permissions: string[]) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      if (!req.user) {
        const response: ApiResponse = {
          success: false,
          error: 'Authentication required',
          timestamp: new Date().toISOString()
        };
        return res.status(401).json(response);
      }

      const hasPermission = permissions.some(permission => 
        req.user!.permissions.includes(permission) || 
        req.user!.role === 'admin' // Admins have all permissions
      );

      if (!hasPermission) {
        logger.warn(`⚠️ Access denied for user ${req.user.email}. Required permissions: ${permissions.join(', ')}`);
        const response: ApiResponse = {
          success: false,
          error: 'Insufficient permissions',
          timestamp: new Date().toISOString()
        };
        return res.status(403).json(response);
      }

      logger.info(`✅ Permission authorization passed for ${req.user.email}`);
      next();
    } catch (error) {
      logger.error('❌ Permission authorization error:', error);
      const response: ApiResponse = {
        success: false,
        error: 'Authorization failed',
        timestamp: new Date().toISOString()
      };
      res.status(500).json(response);
    }
  };
};

/**
 * Admin Only Middleware
 * Shortcut for requiring admin role
 */
export const adminOnly = requireRole('admin');

/**
 * Agent or Admin Middleware
 * Allows agents and admins
 */
export const agentOrAdmin = requireRole('agent', 'admin');

/**
 * Generate JWT Token
 * Utility function to generate JWT tokens
 */
export const generateToken = (payload: {
  id: string;
  email: string;
  role: 'admin' | 'agent' | 'user';
  permissions?: string[];
}): string => {
  const jwtSecret = process.env.JWT_SECRET;
  if (!jwtSecret) {
    throw new Error('JWT_SECRET environment variable is not set');
  }

  const expiresIn: string = process.env.JWT_EXPIRES_IN || '24h';

  return jwt.sign(
    {
      id: payload.id,
      email: payload.email,
      role: payload.role,
      permissions: payload.permissions || []
    },
    jwtSecret,
    { expiresIn: expiresIn as any }
  );
};

/**
 * Verify JWT Token
 * Utility function to verify JWT tokens
 */
export const verifyToken = (token: string): Promise<any> => {
  return new Promise((resolve, reject) => {
    const jwtSecret = process.env.JWT_SECRET;
    if (!jwtSecret) {
      return reject(new Error('JWT_SECRET environment variable is not set'));
    }

    jwt.verify(token, jwtSecret, (err, decoded) => {
      if (err) {
        return reject(err);
      }
      resolve(decoded);
    });
  });
};

/**
 * Rate Limiting Middleware
 * Simple in-memory rate limiting (for production, use Redis)
 */
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

export const rateLimit = (options: {
  windowMs: number; // Time window in milliseconds
  maxRequests: number; // Maximum requests per window
  message?: string;
}) => {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = req.ip || 'unknown';
      const now = Date.now();
      
      // Clean up expired entries
      for (const [k, v] of rateLimitStore.entries()) {
        if (now > v.resetTime) {
          rateLimitStore.delete(k);
        }
      }

      const record = rateLimitStore.get(key);
      
      if (!record) {
        // First request from this IP
        rateLimitStore.set(key, {
          count: 1,
          resetTime: now + options.windowMs
        });
        return next();
      }

      if (now > record.resetTime) {
        // Window has expired, reset
        rateLimitStore.set(key, {
          count: 1,
          resetTime: now + options.windowMs
        });
        return next();
      }

      if (record.count >= options.maxRequests) {
        // Rate limit exceeded
        logger.warn(`⚠️ Rate limit exceeded for IP: ${key}`);
        const response: ApiResponse = {
          success: false,
          error: options.message || 'Too many requests, please try again later',
          timestamp: new Date().toISOString()
        };
        return res.status(429).json(response);
      }

      // Increment counter
      record.count++;
      rateLimitStore.set(key, record);
      next();
    } catch (error) {
      logger.error('❌ Rate limiting error:', error);
      next(); // Continue on error
    }
  };
};

/**
 * API Key Authentication Middleware
 * For server-to-server communication
 */
export const authenticateApiKey = (req: Request, res: Response, next: NextFunction) => {
  try {
    const apiKey = req.headers['x-api-key'] as string;
    
    if (!apiKey) {
      const response: ApiResponse = {
        success: false,
        error: 'API key is required',
        timestamp: new Date().toISOString()
      };
      return res.status(401).json(response);
    }

    const validApiKey = process.env.API_KEY;
    if (!validApiKey) {
      logger.error('❌ API_KEY environment variable is not set');
      const response: ApiResponse = {
        success: false,
        error: 'Server configuration error',
        timestamp: new Date().toISOString()
      };
      return res.status(500).json(response);
    }

    if (apiKey !== validApiKey) {
      logger.warn('⚠️ Invalid API key provided');
      const response: ApiResponse = {
        success: false,
        error: 'Invalid API key',
        timestamp: new Date().toISOString()
      };
      return res.status(403).json(response);
    }

    logger.info('✅ API key authentication successful');
    next();
  } catch (error) {
    logger.error('❌ API key authentication error:', error);
    const response: ApiResponse = {
      success: false,
      error: 'Authentication failed',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
};