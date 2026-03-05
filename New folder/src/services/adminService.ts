import { databaseService } from './database';
import { logger } from '../utils/logger';
import { AdminCredentials, AdminUser, AdminSettings, UpdateAdminSettingsRequest } from '../types/admin';
import * as crypto from 'crypto';

/**
 * Admin Service
 * خدمة إدارة لوحة الأدمن
 */
export class AdminService {
  private static instance: AdminService;
  private readonly adminsCollection = 'admins';
  private readonly settingsCollection = 'admin_settings';
  private readonly DEFAULT_USERNAME = 'admin';
  private readonly DEFAULT_PASSWORD = 'admin';
  private readonly DEFAULT_WHATSAPP = '+966500000000';

  private constructor() {}

  public static getInstance(): AdminService {
    if (!AdminService.instance) {
      AdminService.instance = new AdminService();
    }
    return AdminService.instance;
  }

  /**
   * تهيئة الأدمن الافتراضي
   */
  public async initializeDefaultAdmin(): Promise<void> {
    try {
      const db = databaseService.getDatabase();
      const adminsSnapshot = await db.collection(this.adminsCollection).limit(1).get();

      if (adminsSnapshot.empty) {
        logger.info('🔧 Creating default admin user...');
        
        const passwordHash = this.hashPassword(this.DEFAULT_PASSWORD);
        const adminData: Omit<AdminUser, 'id'> = {
          username: this.DEFAULT_USERNAME,
          passwordHash,
          createdAt: new Date(),
          updatedAt: new Date()
        };

        const docRef = await db.collection(this.adminsCollection).add(adminData);
        logger.info(`✅ Default admin created with ID: ${docRef.id}`);

        // إنشاء الإعدادات الافتراضية
        const settingsData: Omit<AdminSettings, 'id'> = {
          whatsappPhoneNumber: this.DEFAULT_WHATSAPP,
          updatedAt: new Date()
        };

        await db.collection(this.settingsCollection).doc('default').set(settingsData);
        logger.info('✅ Default admin settings created');
      }
    } catch (error) {
      logger.error('❌ Error initializing default admin:', error);
      throw error;
    }
  }

  /**
   * تسجيل دخول الأدمن
   */
  public async login(credentials: AdminCredentials): Promise<{ success: boolean; adminId?: string; error?: string }> {
    try {
      const db = databaseService.getDatabase();
      const adminsSnapshot = await db.collection(this.adminsCollection)
        .where('username', '==', credentials.username)
        .limit(1)
        .get();

      if (adminsSnapshot.empty) {
        return { success: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة' };
      }

      const adminDoc = adminsSnapshot.docs[0];
      if (!adminDoc) {
        return { success: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة' };
      }

      const adminData = adminDoc.data() as Omit<AdminUser, 'id'>;
      const passwordHash = this.hashPassword(credentials.password);

      if (adminData.passwordHash !== passwordHash) {
        return { success: false, error: 'اسم المستخدم أو كلمة المرور غير صحيحة' };
      }

      logger.info(`✅ Admin logged in: ${credentials.username}`);
      return { success: true, adminId: adminDoc.id };
    } catch (error) {
      logger.error('❌ Error during admin login:', error);
      return { success: false, error: 'خطأ في تسجيل الدخول' };
    }
  }

  /**
   * تحديث اسم المستخدم
   */
  public async updateUsername(adminId: string, newUsername: string): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate inputs
      if (!adminId || !newUsername || newUsername.trim() === '') {
        return { success: false, error: 'اسم المستخدم مطلوب' };
      }

      const db = databaseService.getDatabase();
      
      // Check if admin exists
      const adminDoc = await db.collection(this.adminsCollection).doc(adminId).get();
      if (!adminDoc.exists) {
        return { success: false, error: 'المستخدم غير موجود' };
      }
      
      // التحقق من عدم وجود اسم مستخدم مكرر
      const existingSnapshot = await db.collection(this.adminsCollection)
        .where('username', '==', newUsername)
        .limit(1)
        .get();

      if (!existingSnapshot.empty) {
        const existingDoc = existingSnapshot.docs[0];
        if (existingDoc && existingDoc.id !== adminId) {
          return { success: false, error: 'اسم المستخدم موجود بالفعل' };
        }
      }

      await db.collection(this.adminsCollection).doc(adminId).update({
        username: newUsername,
        updatedAt: new Date()
      });

      logger.info(`✅ Admin username updated: ${newUsername}`);
      return { success: true };
    } catch (error) {
      logger.error('❌ Error updating username:', error);
      return { success: false, error: 'خطأ في تحديث اسم المستخدم' };
    }
  }

  /**
   * تحديث كلمة المرور
   */
  public async updatePassword(
    adminId: string, 
    currentPassword: string, 
    newPassword: string
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate inputs
      if (!adminId || !currentPassword || !newPassword) {
        return { success: false, error: 'جميع الحقول مطلوبة' };
      }

      const db = databaseService.getDatabase();
      const adminDoc = await db.collection(this.adminsCollection).doc(adminId).get();

      if (!adminDoc.exists) {
        return { success: false, error: 'المستخدم غير موجود' };
      }

      const adminData = adminDoc.data() as Omit<AdminUser, 'id'>;
      if (!adminData) {
        return { success: false, error: 'المستخدم غير موجود' };
      }

      const currentPasswordHash = this.hashPassword(currentPassword);

      if (adminData.passwordHash !== currentPasswordHash) {
        return { success: false, error: 'كلمة المرور الحالية غير صحيحة' };
      }

      const newPasswordHash = this.hashPassword(newPassword);
      await db.collection(this.adminsCollection).doc(adminId).update({
        passwordHash: newPasswordHash,
        updatedAt: new Date()
      });

      logger.info('✅ Admin password updated');
      return { success: true };
    } catch (error) {
      logger.error('❌ Error updating password:', error);
      return { success: false, error: 'خطأ في تحديث كلمة المرور' };
    }
  }

  /**
   * تحديث رقم الواتساب
   */
  public async updateWhatsAppNumber(phoneNumber: string): Promise<{ success: boolean; error?: string }> {
    try {
      const db = databaseService.getDatabase();
      await db.collection(this.settingsCollection).doc('default').set({
        whatsappPhoneNumber: phoneNumber,
        updatedAt: new Date()
      }, { merge: true });

      logger.info(`✅ WhatsApp number updated: ${phoneNumber}`);
      return { success: true };
    } catch (error) {
      logger.error('❌ Error updating WhatsApp number:', error);
      return { success: false, error: 'خطأ في تحديث رقم الواتساب' };
    }
  }

  /**
   * الحصول على رقم الواتساب
   */
  public async getWhatsAppNumber(): Promise<string> {
    try {
      const db = databaseService.getDatabase();
      const settingsDoc = await db.collection(this.settingsCollection).doc('default').get();

      if (settingsDoc.exists) {
        const settingsData = settingsDoc.data();
        if (settingsData) {
          const settings = settingsData as AdminSettings;
          return settings.whatsappPhoneNumber;
        }
      }

      return this.DEFAULT_WHATSAPP;
    } catch (error) {
      logger.error('❌ Error getting WhatsApp number:', error);
      return this.DEFAULT_WHATSAPP;
    }
  }

  /**
   * الحصول على معلومات الأدمن
   */
  public async getAdminInfo(adminId: string): Promise<{ username: string; whatsappPhoneNumber: string } | null> {
    try {
      const db = databaseService.getDatabase();
      const adminDoc = await db.collection(this.adminsCollection).doc(adminId).get();

      if (!adminDoc.exists) {
        return null;
      }

      const docData = adminDoc.data();
      if (!docData) {
        return null;
      }

      const adminData = docData as Omit<AdminUser, 'id'>;
      const whatsappNumber = await this.getWhatsAppNumber();

      return {
        username: adminData.username,
        whatsappPhoneNumber: whatsappNumber
      };
    } catch (error) {
      logger.error('❌ Error getting admin info:', error);
      return null;
    }
  }

  /**
   * تشفير كلمة المرور
   */
  private hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex');
  }
}

export const adminService = AdminService.getInstance();
export default adminService;
