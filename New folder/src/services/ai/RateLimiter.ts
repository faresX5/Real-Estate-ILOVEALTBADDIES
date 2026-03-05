import { databaseService } from '../database';
import { logger } from '../../utils/logger';

/**
 * User Usage - تتبع استخدام المستخدم
 */
export interface UserUsage {
  userId: string;
  date: string; // YYYY-MM-DD
  messageCount: number;
  lastMessageAt: Date;
  messages?: Array<{
    timestamp: Date;
    intent?: any;
    propertiesFound?: number;
    fromCache?: boolean;
  }>;
}

/**
 * Limit Check Result
 */
export interface LimitCheckResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  current: number;
  limit: number;
}

/**
 * Rate Limiter - محدد المعدل
 * يطبق حد يومي للرسائل لكل مستخدم (افتراضياً 15 رسالة)
 */
export class RateLimiter {
  private readonly DAILY_LIMIT: number;
  private usageCache: Map<string, UserUsage>;
  private cleanupInterval: NodeJS.Timeout | null = null;
  private readonly CACHE_CLEANUP_INTERVAL = 60 * 60 * 1000; // ساعة واحدة

  constructor(dailyLimit: number = 15) {
    this.DAILY_LIMIT = dailyLimit;
    this.usageCache = new Map();
    
    // تنظيف الـ Cache بشكل دوري
    this.startCacheCleanup();
  }

  /**
   * التحقق من الحد اليومي
   */
  async checkLimit(userId: string): Promise<LimitCheckResult> {
    try {
      const today = this.getTodayString();
      const key = this.getCacheKey(userId, today);

      // محاولة الحصول من Cache
      let usage = this.usageCache.get(key);

      if (!usage) {
        // جلب من قاعدة البيانات
        const dbUsage = await this.getUsageFromDB(userId, today);
        
        if (dbUsage) {
          usage = dbUsage;
        } else {
          // مستخدم جديد اليوم
          usage = this.createNewUsage(userId, today);
        }

        // حفظ في Cache
        this.usageCache.set(key, usage);
      }

      const remaining = this.DAILY_LIMIT - usage.messageCount;
      const allowed = remaining > 0;
      const resetAt = this.getResetTime();

      return {
        allowed,
        remaining: Math.max(0, remaining),
        resetAt,
        current: usage.messageCount,
        limit: this.DAILY_LIMIT
      };
    } catch (error) {
      logger.error('❌ Error checking rate limit:', error);
      
      // في حالة الخطأ، نسمح بالطلب (fail-open)
      return {
        allowed: true,
        remaining: this.DAILY_LIMIT,
        resetAt: this.getResetTime(),
        current: 0,
        limit: this.DAILY_LIMIT
      };
    }
  }

  /**
   * زيادة عداد الاستخدام
   */
  async incrementUsage(
    userId: string,
    metadata?: {
      intent?: any;
      propertiesFound?: number;
      fromCache?: boolean;
    }
  ): Promise<void> {
    try {
      const today = this.getTodayString();
      const key = this.getCacheKey(userId, today);

      let usage = this.usageCache.get(key);

      if (!usage) {
        const dbUsage = await this.getUsageFromDB(userId, today);
        if (dbUsage) {
          usage = dbUsage;
        } else {
          usage = this.createNewUsage(userId, today);
        }
      }

      // زيادة العداد
      usage.messageCount++;
      usage.lastMessageAt = new Date();

      // إضافة تفاصيل الرسالة
      if (metadata) {
        if (!usage.messages) usage.messages = [];
        usage.messages.push({
          timestamp: new Date(),
          ...metadata
        });
      }

      // تحديث Cache
      this.usageCache.set(key, usage);

      // حفظ في قاعدة البيانات (async، لا ننتظر)
      this.saveUsageToDB(usage).catch(err => {
        logger.error('❌ Error saving usage to DB:', err);
      });

      logger.info(`📊 Usage incremented for user ${userId}: ${usage.messageCount}/${this.DAILY_LIMIT}`);
    } catch (error) {
      logger.error('❌ Error incrementing usage:', error);
    }
  }

  /**
   * جلب الاستخدام من قاعدة البيانات
   */
  private async getUsageFromDB(userId: string, date: string): Promise<UserUsage | null> {
    try {
      const docId = this.getDocId(userId, date);
      const db = (databaseService as any).db;
      
      if (!db) {
        logger.warn('⚠️ Database not available');
        return null;
      }

      const doc = await db.collection('ai_usage').doc(docId).get();

      if (!doc.exists) {
        return null;
      }

      const data = doc.data();
      return {
        userId: data?.userId || userId,
        date: data?.date || date,
        messageCount: data?.messageCount || 0,
        lastMessageAt: data?.lastMessageAt?.toDate() || new Date(),
        messages: data?.messages || []
      };
    } catch (error) {
      logger.error('❌ Error fetching usage from DB:', error);
      return null;
    }
  }

  /**
   * حفظ الاستخدام في قاعدة البيانات
   */
  private async saveUsageToDB(usage: UserUsage): Promise<void> {
    try {
      const docId = this.getDocId(usage.userId, usage.date);
      const db = (databaseService as any).db;
      
      if (!db) {
        logger.warn('⚠️ Database not available');
        return;
      }

      await db.collection('ai_usage').doc(docId).set({
        userId: usage.userId,
        date: usage.date,
        messageCount: usage.messageCount,
        lastMessageAt: usage.lastMessageAt,
        messages: usage.messages || [],
        updatedAt: new Date()
      }, { merge: true });
    } catch (error) {
      logger.error('❌ Error saving usage to DB:', error);
    }
  }

  /**
   * إنشاء استخدام جديد
   */
  private createNewUsage(userId: string, date: string): UserUsage {
    return {
      userId,
      date,
      messageCount: 0,
      lastMessageAt: new Date(),
      messages: []
    };
  }

  /**
   * الحصول على مفتاح الـ Cache
   */
  private getCacheKey(userId: string, date: string): string {
    return `${userId}:${date}`;
  }

  /**
   * الحصول على معرف الـ Document
   */
  private getDocId(userId: string, date: string): string {
    return `${userId}_${date}`;
  }

  /**
   * الحصول على تاريخ اليوم بصيغة YYYY-MM-DD
   */
  private getTodayString(): string {
    const isoString = new Date().toISOString();
    const datePart = isoString.split('T')[0];
    return datePart || isoString.substring(0, 10);
  }

  /**
   * الحصول على وقت إعادة التعيين (منتصف الليل)
   */
  private getResetTime(): Date {
    const resetAt = new Date();
    resetAt.setHours(23, 59, 59, 999);
    return resetAt;
  }

  /**
   * بدء تنظيف الـ Cache الدوري
   */
  private startCacheCleanup(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupOldCache();
    }, this.CACHE_CLEANUP_INTERVAL);
  }

  /**
   * تنظيف الـ Cache القديم
   */
  private cleanupOldCache(): void {
    const today = this.getTodayString();
    let removedCount = 0;

    for (const [key, usage] of this.usageCache.entries()) {
      if (usage.date !== today) {
        this.usageCache.delete(key);
        removedCount++;
      }
    }

    if (removedCount > 0) {
      logger.info(`🧹 Cleaned up ${removedCount} old cache entries`);
    }
  }

  /**
   * مسح الـ Cache (للاختبارات)
   */
  clearCache(): void {
    this.usageCache.clear();
    logger.info('🧹 Cache cleared');
  }

  /**
   * إيقاف التنظيف الدوري
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * الحصول على إحصائيات الاستخدام
   */
  async getUsageStats(userId: string, days: number = 7): Promise<UserUsage[]> {
    const stats: UserUsage[] = [];
    const today = new Date();

    for (let i = 0; i < days; i++) {
      const date = new Date(today);
      date.setDate(date.getDate() - i);
      const isoString = date.toISOString();
      const dateString = isoString.split('T')[0] || isoString.substring(0, 10);

      const usage = await this.getUsageFromDB(userId, dateString);
      if (usage) {
        stats.push(usage);
      }
    }

    return stats;
  }

  /**
   * إعادة تعيين الاستخدام (للاختبارات فقط)
   */
  async resetUsage(userId: string, date?: string): Promise<void> {
    const targetDate = date || this.getTodayString();
    const key = this.getCacheKey(userId, targetDate);
    
    // حذف من Cache
    this.usageCache.delete(key);
    
    // حذف من قاعدة البيانات
    try {
      const docId = this.getDocId(userId, targetDate);
      const db = (databaseService as any).db;
      
      if (db) {
        await db.collection('ai_usage').doc(docId).delete();
        logger.info(`🔄 Reset usage for user ${userId} on ${targetDate}`);
      }
    } catch (error) {
      logger.error('❌ Error resetting usage:', error);
    }
  }

  /**
   * الحصول على حجم الـ Cache
   */
  getCacheSize(): number {
    return this.usageCache.size;
  }
}

// Export singleton instance
export const rateLimiter = new RateLimiter();
