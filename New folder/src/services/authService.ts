import bcryptjs from 'bcryptjs';
import { databaseService } from './database';
import { generateToken } from '../middleware/auth';
import { logger } from '../utils/logger';
import admin from 'firebase-admin';

/**
 * User interface for authentication
 */
interface User {
  id: string;
  email: string;
  password: string;
  role: 'admin' | 'agent' | 'user';
  permissions: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
  profile?: {
    firstName?: string;
    lastName?: string;
    phoneNumber?: string;
  };
}

/**
 * Authentication Service
 * Handles user authentication, registration, and session management
 */
export class AuthService {
  private static instance: AuthService;
  private readonly usersCollection = 'users';

  private constructor() {}

  /**
   * Get singleton instance of AuthService
   */
  public static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  /**
   * Register a new user
   * @param userData - User registration data
   * @returns Promise<{ user: User; token: string }> - User and JWT token
   */
  public async register(userData: {
    email: string;
    password: string;
    role?: 'admin' | 'agent' | 'user';
    profile?: {
      firstName?: string;
      lastName?: string;
      phoneNumber?: string;
    };
  }): Promise<{ user: User; token: string }> {
    try {
      logger.info(`👤 Registering new user: ${userData.email}`);

      // Validate input
      this.validateRegistrationData(userData);

      // Check if user already exists
      const existingUser = await this.getUserByEmail(userData.email);
      if (existingUser) {
        throw new Error('User with this email already exists');
      }

      // Hash password
      const saltRounds = 12;
      const hashedPassword = await bcryptjs.hash(userData.password, saltRounds);

      // Create user document
      const db = databaseService.getDatabase();
      const now = new Date();
      
      const userDoc = {
        email: userData.email.toLowerCase(),
        password: hashedPassword,
        role: userData.role || 'user',
        permissions: this.getDefaultPermissions(userData.role || 'user'),
        isActive: true,
        createdAt: now,
        updatedAt: now,
        profile: userData.profile || {}
      };

      // Save user to database
      const docRef = await db.collection(this.usersCollection).add(userDoc);
      
      // Create user object (without password)
      const user: User = {
        id: docRef.id,
        email: userDoc.email,
        password: '', // Don't return password
        role: userDoc.role,
        permissions: userDoc.permissions,
        isActive: userDoc.isActive,
        createdAt: userDoc.createdAt,
        updatedAt: userDoc.updatedAt,
        profile: userDoc.profile
      };

      // Generate JWT token
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
        permissions: user.permissions
      });

      logger.info(`✅ User registered successfully: ${user.email} (${user.role})`);
      return { user, token };

    } catch (error) {
      logger.error('❌ Error registering user:', error);
      throw new Error(`Registration failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Authenticate user login
   * @param email - User email
   * @param password - User password
   * @returns Promise<{ user: User; token: string }> - User and JWT token
   */
  public async login(email: string, password: string): Promise<{ user: User; token: string }> {
    try {
      logger.info(`🔐 Login attempt for: ${email}`);

      // Validate input
      if (!email || !password) {
        throw new Error('Email and password are required');
      }

      // Get user from database
      const user = await this.getUserByEmail(email);
      if (!user) {
        throw new Error('Invalid email or password');
      }

      // Check if user is active
      if (!user.isActive) {
        throw new Error('Account is deactivated');
      }

      // Verify password
      const isPasswordValid = await bcryptjs.compare(password, user.password);
      if (!isPasswordValid) {
        throw new Error('Invalid email or password');
      }

      // Generate JWT token
      const token = generateToken({
        id: user.id,
        email: user.email,
        role: user.role,
        permissions: user.permissions
      });

      // Update last login time
      await this.updateLastLogin(user.id);

      // Return user without password
      const userResponse: User = {
        ...user,
        password: '' // Don't return password
      };

      logger.info(`✅ User logged in successfully: ${user.email} (${user.role})`);
      return { user: userResponse, token };

    } catch (error) {
      logger.error('❌ Error during login:', error);
      throw new Error(`Login failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get user by ID
   * @param userId - User ID
   * @returns Promise<User | null> - User or null if not found
   */
  public async getUserById(userId: string): Promise<User | null> {
    try {
      logger.info(`🔍 Getting user by ID: ${userId}`);

      if (!userId) {
        throw new Error('User ID is required');
      }

      const db = databaseService.getDatabase();
      const doc = await db.collection(this.usersCollection).doc(userId).get();

      if (!doc.exists) {
        logger.info(`📭 User not found: ${userId}`);
        return null;
      }

      const data = doc.data();
      if (!data) {
        logger.warn(`⚠️ User document exists but has no data: ${userId}`);
        return null;
      }

      const user = this.mapFirestoreToUser(doc.id, data);
      logger.info(`✅ Retrieved user: ${user.email}`);
      
      return user;

    } catch (error) {
      logger.error(`❌ Error getting user ${userId}:`, error);
      throw new Error(`Failed to get user: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get user by email
   * @param email - User email
   * @returns Promise<User | null> - User or null if not found
   */
  public async getUserByEmail(email: string): Promise<User | null> {
    try {
      if (!email) {
        return null;
      }

      const db = databaseService.getDatabase();
      const snapshot = await db.collection(this.usersCollection)
        .where('email', '==', email.toLowerCase())
        .limit(1)
        .get();

      if (snapshot.empty) {
        return null;
      }

      const doc = snapshot.docs[0];
      if (!doc) {
        return null;
      }
      
      const data = doc.data();
      
      return this.mapFirestoreToUser(doc.id, data);

    } catch (error) {
      logger.error(`❌ Error getting user by email ${email}:`, error);
      throw new Error(`Failed to get user: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Update user profile
   * @param userId - User ID
   * @param updates - Profile updates
   * @returns Promise<User> - Updated user
   */
  public async updateProfile(userId: string, updates: {
    profile?: {
      firstName?: string;
      lastName?: string;
      phoneNumber?: string;
    };
    email?: string;
  }): Promise<User> {
    try {
      logger.info(`🔄 Updating profile for user: ${userId}`);

      if (!userId) {
        throw new Error('User ID is required');
      }

      const db = databaseService.getDatabase();
      const docRef = db.collection(this.usersCollection).doc(userId);
      
      // Check if user exists
      const doc = await docRef.get();
      if (!doc.exists) {
        throw new Error(`User not found: ${userId}`);
      }

      // Prepare update data
      const updateData: any = {
        updatedAt: new Date()
      };

      if (updates.profile) {
        updateData.profile = updates.profile;
      }

      if (updates.email) {
        // Check if new email is already taken
        const existingUser = await this.getUserByEmail(updates.email);
        if (existingUser && existingUser.id !== userId) {
          throw new Error('Email is already taken');
        }
        updateData.email = updates.email.toLowerCase();
      }

      // Update the document
      await docRef.update(updateData);
      
      // Retrieve the updated document
      const updatedDoc = await docRef.get();
      const updatedUser = this.mapFirestoreToUser(userId, updatedDoc.data()!);

      logger.info(`✅ Profile updated successfully for user: ${userId}`);
      return updatedUser;

    } catch (error) {
      logger.error(`❌ Error updating profile for user ${userId}:`, error);
      throw new Error(`Failed to update profile: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Change user password
   * @param userId - User ID
   * @param currentPassword - Current password
   * @param newPassword - New password
   * @returns Promise<boolean> - Success status
   */
  public async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<boolean> {
    try {
      logger.info(`🔐 Changing password for user: ${userId}`);

      if (!userId || !currentPassword || !newPassword) {
        throw new Error('User ID, current password, and new password are required');
      }

      // Get user
      const user = await this.getUserById(userId);
      if (!user) {
        throw new Error('User not found');
      }

      // Verify current password
      const isCurrentPasswordValid = await bcryptjs.compare(currentPassword, user.password);
      if (!isCurrentPasswordValid) {
        throw new Error('Current password is incorrect');
      }

      // Validate new password
      this.validatePassword(newPassword);

      // Hash new password
      const saltRounds = 12;
      const hashedNewPassword = await bcryptjs.hash(newPassword, saltRounds);

      // Update password in database
      const db = databaseService.getDatabase();
      await db.collection(this.usersCollection).doc(userId).update({
        password: hashedNewPassword,
        updatedAt: new Date()
      });

      logger.info(`✅ Password changed successfully for user: ${userId}`);
      return true;

    } catch (error) {
      logger.error(`❌ Error changing password for user ${userId}:`, error);
      throw new Error(`Failed to change password: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Deactivate user account
   * @param userId - User ID
   * @returns Promise<boolean> - Success status
   */
  public async deactivateUser(userId: string): Promise<boolean> {
    try {
      logger.info(`🚫 Deactivating user: ${userId}`);

      if (!userId) {
        throw new Error('User ID is required');
      }

      const db = databaseService.getDatabase();
      const docRef = db.collection(this.usersCollection).doc(userId);
      
      // Check if user exists
      const doc = await docRef.get();
      if (!doc.exists) {
        throw new Error(`User not found: ${userId}`);
      }

      // Deactivate user
      await docRef.update({
        isActive: false,
        updatedAt: new Date()
      });

      logger.info(`✅ User deactivated successfully: ${userId}`);
      return true;

    } catch (error) {
      logger.error(`❌ Error deactivating user ${userId}:`, error);
      throw new Error(`Failed to deactivate user: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ================================
  // Private Helper Methods
  // ================================

  /**
   * Validate registration data
   * @param userData - User registration data
   */
  private validateRegistrationData(userData: {
    email: string;
    password: string;
    role?: string;
  }): void {
    if (!userData.email || !userData.password) {
      throw new Error('Email and password are required');
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(userData.email)) {
      throw new Error('Invalid email format');
    }

    // Validate password
    this.validatePassword(userData.password);

    // Validate role
    if (userData.role && !['admin', 'agent', 'user'].includes(userData.role)) {
      throw new Error('Invalid role');
    }
  }

  /**
   * Validate password strength
   * @param password - Password to validate
   */
  private validatePassword(password: string): void {
    if (password.length < 8) {
      throw new Error('Password must be at least 8 characters long');
    }

    if (!/(?=.*[a-z])/.test(password)) {
      throw new Error('Password must contain at least one lowercase letter');
    }

    if (!/(?=.*[A-Z])/.test(password)) {
      throw new Error('Password must contain at least one uppercase letter');
    }

    if (!/(?=.*\d)/.test(password)) {
      throw new Error('Password must contain at least one number');
    }
  }

  /**
   * Get default permissions for a role
   * @param role - User role
   * @returns Array of permissions
   */
  private getDefaultPermissions(role: 'admin' | 'agent' | 'user'): string[] {
    switch (role) {
      case 'admin':
        return [
          'properties:read',
          'properties:write',
          'properties:delete',
          'bookings:read',
          'bookings:write',
          'bookings:delete',
          'analytics:read',
          'users:read',
          'users:write',
          'users:delete'
        ];
      case 'agent':
        return [
          'properties:read',
          'properties:write',
          'bookings:read',
          'bookings:write',
          'analytics:read'
        ];
      case 'user':
        return [
          'properties:read',
          'bookings:write'
        ];
      default:
        return ['properties:read'];
    }
  }

  /**
   * Update last login time
   * @param userId - User ID
   */
  private async updateLastLogin(userId: string): Promise<void> {
    try {
      const db = databaseService.getDatabase();
      await db.collection(this.usersCollection).doc(userId).update({
        lastLoginAt: new Date(),
        updatedAt: new Date()
      });
    } catch (error) {
      logger.warn(`⚠️ Failed to update last login for user ${userId}:`, error);
      // Don't throw error, as this is not critical
    }
  }

  /**
   * Map Firestore document to User interface
   * @param id - Document ID
   * @param data - Document data
   * @returns User object
   */
  private mapFirestoreToUser(id: string, data: any): User {
    return {
      id,
      email: data.email || '',
      password: data.password || '',
      role: data.role || 'user',
      permissions: data.permissions || [],
      isActive: data.isActive !== false, // Default to true if not specified
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date(),
      profile: data.profile || {}
    };
  }
}

// Export singleton instance
export const authService = AuthService.getInstance();
export default authService;