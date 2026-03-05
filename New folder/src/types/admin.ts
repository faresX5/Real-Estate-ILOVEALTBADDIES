/**
 * Admin Types
 * أنواع بيانات لوحة الإدارة
 */

/**
 * بيانات تسجيل دخول الأدمن
 */
export interface AdminCredentials {
  username: string;
  password: string;
}

/**
 * بيانات الأدمن المحفوظة
 */
export interface AdminUser {
  id: string;
  username: string;
  passwordHash: string;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * إعدادات الأدمن
 */
export interface AdminSettings {
  id: string;
  whatsappPhoneNumber: string; // رقم الواتساب للحجوزات
  updatedAt: Date;
}

/**
 * طلب تحديث إعدادات الأدمن
 */
export interface UpdateAdminSettingsRequest {
  username?: string;
  currentPassword?: string;
  newPassword?: string;
  whatsappPhoneNumber?: string;
}

/**
 * استجابة تسجيل الدخول
 */
export interface AdminLoginResponse {
  success: boolean;
  token?: string;
  error?: string;
}
