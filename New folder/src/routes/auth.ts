import express from 'express';
import { authService } from '../services/authService';
import { authenticateToken, rateLimit } from '../middleware/auth';
import { logger } from '../utils/logger';
import { ApiResponse } from '../types';

const router = express.Router();

// Rate limiting for auth endpoints
const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  maxRequests: 5, // 5 attempts per window
  message: 'Too many authentication attempts, please try again later'
});

/**
 * POST /api/auth/register
 * Register a new user
 */
router.post('/register', authRateLimit, async (req, res) => {
  try {
    logger.info('👤 POST /api/auth/register - User registration', { email: req.body.email });

    const { email, password, role, profile } = req.body;

    if (!email || !password) {
      const response: ApiResponse = {
        success: false,
        error: 'Email and password are required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const result = await authService.register({
      email,
      password,
      role,
      profile
    });

    const response: ApiResponse = {
      success: true,
      data: {
        user: result.user,
        token: result.token
      },
      message: 'User registered successfully',
      timestamp: new Date().toISOString()
    };

    res.status(201).json(response);
  } catch (error) {
    logger.error('❌ Error registering user:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Registration failed',
      timestamp: new Date().toISOString()
    };
    res.status(400).json(response);
  }
});

/**
 * POST /api/auth/login
 * User login
 */
router.post('/login', authRateLimit, async (req, res) => {
  try {
    logger.info('🔐 POST /api/auth/login - User login', { email: req.body.email });

    const { email, password } = req.body;

    if (!email || !password) {
      const response: ApiResponse = {
        success: false,
        error: 'Email and password are required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const result = await authService.login(email, password);

    const response: ApiResponse = {
      success: true,
      data: {
        user: result.user,
        token: result.token
      },
      message: 'Login successful',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error during login:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Login failed',
      timestamp: new Date().toISOString()
    };
    res.status(401).json(response);
  }
});

/**
 * GET /api/auth/profile
 * Get current user profile
 */
router.get('/profile', authenticateToken, async (req, res) => {
  try {
    logger.info(`👤 GET /api/auth/profile - Getting profile for user: ${req.user?.id}`);

    if (!req.user) {
      const response: ApiResponse = {
        success: false,
        error: 'User not authenticated',
        timestamp: new Date().toISOString()
      };
      return res.status(401).json(response);
    }

    const user = await authService.getUserById(req.user.id);

    if (!user) {
      const response: ApiResponse = {
        success: false,
        error: 'User not found',
        timestamp: new Date().toISOString()
      };
      return res.status(404).json(response);
    }

    // Remove password from response
    const userResponse = {
      ...user,
      password: undefined
    };

    const response: ApiResponse = {
      success: true,
      data: userResponse,
      message: 'Profile retrieved successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error getting user profile:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get profile',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * PUT /api/auth/profile
 * Update current user profile
 */
router.put('/profile', authenticateToken, async (req, res) => {
  try {
    logger.info(`🔄 PUT /api/auth/profile - Updating profile for user: ${req.user?.id}`);

    if (!req.user) {
      const response: ApiResponse = {
        success: false,
        error: 'User not authenticated',
        timestamp: new Date().toISOString()
      };
      return res.status(401).json(response);
    }

    const { profile, email } = req.body;

    const updatedUser = await authService.updateProfile(req.user.id, {
      profile,
      email
    });

    // Remove password from response
    const userResponse = {
      ...updatedUser,
      password: undefined
    };

    const response: ApiResponse = {
      success: true,
      data: userResponse,
      message: 'Profile updated successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error updating user profile:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update profile',
      timestamp: new Date().toISOString()
    };
    res.status(400).json(response);
  }
});

/**
 * POST /api/auth/change-password
 * Change user password
 */
router.post('/change-password', authenticateToken, async (req, res) => {
  try {
    logger.info(`🔐 POST /api/auth/change-password - Changing password for user: ${req.user?.id}`);

    if (!req.user) {
      const response: ApiResponse = {
        success: false,
        error: 'User not authenticated',
        timestamp: new Date().toISOString()
      };
      return res.status(401).json(response);
    }

    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      const response: ApiResponse = {
        success: false,
        error: 'Current password and new password are required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const success = await authService.changePassword(req.user.id, currentPassword, newPassword);

    const response: ApiResponse = {
      success,
      message: success ? 'Password changed successfully' : 'Failed to change password',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error changing password:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Failed to change password',
      timestamp: new Date().toISOString()
    };
    res.status(400).json(response);
  }
});

/**
 * POST /api/auth/logout
 * User logout (client-side token invalidation)
 */
router.post('/logout', authenticateToken, async (req, res) => {
  try {
    logger.info(`👋 POST /api/auth/logout - User logout: ${req.user?.email}`);

    // In a JWT-based system, logout is typically handled client-side
    // by removing the token. For server-side logout, you would need
    // to maintain a blacklist of tokens or use shorter expiration times.

    const response: ApiResponse = {
      success: true,
      message: 'Logout successful. Please remove the token from client storage.',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error during logout:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Logout failed',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * POST /api/auth/verify-token
 * Verify JWT token validity
 */
router.post('/verify-token', async (req, res) => {
  try {
    logger.info('🔍 POST /api/auth/verify-token - Token verification');

    const { token } = req.body;

    if (!token) {
      const response: ApiResponse = {
        success: false,
        error: 'Token is required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    // Use the auth middleware to verify token
    const authHeader = `Bearer ${token}`;
    req.headers['authorization'] = authHeader;

    // This is a simplified verification - in practice, you'd use the verifyToken utility
    const response: ApiResponse = {
      success: true,
      message: 'Token verification endpoint - use middleware for actual verification',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error verifying token:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Token verification failed',
      timestamp: new Date().toISOString()
    };
    res.status(401).json(response);
  }
});

export default router;