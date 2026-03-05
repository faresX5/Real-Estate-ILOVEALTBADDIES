/**
 * AICache - التخزين المؤقت للذكاء الاصطناعي
 * يحفظ النتائج المتكررة لتوفير 35-40% من الطلبات
 */

import * as crypto from 'crypto';
import { UserIntent } from './IntentAnalyzer';
import { logger } from '../../utils/logger';

// Property suggestion interface (will be used by the orchestrator)
export interface PropertySuggestion {
  property: any;
  reason: string;
  matchScore: number;
}

export interface CacheEntry {
  key: string;
  intent: UserIntent;
  result: PropertySuggestion[];
  timestamp: number;
  expiresAt: Date;
  hitCount: number;
}

export interface CacheStats {
  totalEntries: number;
  hits: number;
  misses: number;
  hitRate: number;
  oldestEntry?: Date;
  newestEntry?: Date;
}

export class AICache {
  private cache: Map<string, CacheEntry>;
  private readonly TTL: number; // Time to live in milliseconds
  private hits: number = 0;
  private misses: number = 0;
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor(ttlMinutes: number = 60) {
    this.cache = new Map();
    this.TTL = ttlMinutes * 60 * 1000; // Convert to milliseconds
    
    // تنظيف تلقائي كل 10 دقائق
    this.startCleanupInterval();
    
    logger.info(`🗄️ AICache initialized with TTL: ${ttlMinutes} minutes`);
  }

  /**
   * إنشاء مفتاح فريد من النية
   */
  generateKey(intent: UserIntent): string {
    // تطبيع البيانات لضمان تطابق المفاتيح
    const normalized = {
      type: intent.type,
      location: intent.location?.sort(),
      priceRange: intent.priceRange,
      propertyType: intent.propertyType,
      bedrooms: intent.bedrooms,
      bathrooms: intent.bathrooms,
      area: intent.area
    };

    const json = JSON.stringify(normalized);
    const hash = crypto.createHash('md5').update(json).digest('hex');
    
    return hash;
  }

  /**
   * الحصول على نتيجة من الـ Cache
   */
  get(intent: UserIntent): PropertySuggestion[] | null {
    const key = this.generateKey(intent);
    const entry = this.cache.get(key);

    if (!entry) {
      this.misses++;
      logger.info(`❌ Cache MISS for key: ${key.substring(0, 8)}...`);
      return null;
    }

    // تحقق من الصلاحية
    if (Date.now() > entry.expiresAt.getTime()) {
      this.cache.delete(key);
      this.misses++;
      logger.info(`⏰ Cache EXPIRED for key: ${key.substring(0, 8)}...`);
      return null;
    }

    // زيادة عداد الاستخدام
    entry.hitCount++;
    this.hits++;
    
    logger.info(`✅ Cache HIT for key: ${key.substring(0, 8)}... (hits: ${entry.hitCount})`);
    return entry.result;
  }

  /**
   * حفظ نتيجة في الـ Cache
   */
  set(intent: UserIntent, result: PropertySuggestion[]): void {
    const key = this.generateKey(intent);
    const now = Date.now();
    const expiresAt = new Date(now + this.TTL);

    const entry: CacheEntry = {
      key,
      intent,
      result,
      timestamp: now,
      expiresAt,
      hitCount: 0
    };

    this.cache.set(key, entry);
    
    logger.info(`💾 Cache STORED for key: ${key.substring(0, 8)}... (expires: ${expiresAt.toLocaleTimeString('ar-SA')})`);
  }

  /**
   * مسح الـ Cache بالكامل
   */
  clear(): void {
    const size = this.cache.size;
    this.cache.clear();
    this.hits = 0;
    this.misses = 0;
    
    logger.info(`🗑️ Cache CLEARED (${size} entries removed)`);
  }

  /**
   * مسح المدخلات المنتهية الصلاحية
   */
  clearExpired(): number {
    const now = Date.now();
    let removed = 0;

    for (const [key, entry] of this.cache.entries()) {
      if (now > entry.expiresAt.getTime()) {
        this.cache.delete(key);
        removed++;
      }
    }

    if (removed > 0) {
      logger.info(`🧹 Cleaned up ${removed} expired cache entries`);
    }

    return removed;
  }

  /**
   * الحصول على إحصائيات الـ Cache
   */
  getStats(): CacheStats {
    const total = this.hits + this.misses;
    const hitRate = total > 0 ? (this.hits / total) * 100 : 0;

    const entries = Array.from(this.cache.values());
    const timestamps = entries.map(e => new Date(e.timestamp));

    const stats: CacheStats = {
      totalEntries: this.cache.size,
      hits: this.hits,
      misses: this.misses,
      hitRate: parseFloat(hitRate.toFixed(2))
    };

    if (timestamps.length > 0) {
      stats.oldestEntry = new Date(Math.min(...timestamps.map(d => d.getTime())));
      stats.newestEntry = new Date(Math.max(...timestamps.map(d => d.getTime())));
    }

    return stats;
  }

  /**
   * الحصول على أكثر المدخلات استخداماً
   */
  getTopEntries(limit: number = 10): CacheEntry[] {
    return Array.from(this.cache.values())
      .sort((a, b) => b.hitCount - a.hitCount)
      .slice(0, limit);
  }

  /**
   * الحصول على حجم الـ Cache
   */
  getSize(): number {
    return this.cache.size;
  }

  /**
   * التحقق من وجود مفتاح
   */
  has(intent: UserIntent): boolean {
    const key = this.generateKey(intent);
    return this.cache.has(key);
  }

  /**
   * حذف مدخل معين
   */
  delete(intent: UserIntent): boolean {
    const key = this.generateKey(intent);
    const deleted = this.cache.delete(key);
    
    if (deleted) {
      logger.info(`🗑️ Cache entry deleted for key: ${key.substring(0, 8)}...`);
    }
    
    return deleted;
  }

  /**
   * بدء التنظيف التلقائي
   */
  private startCleanupInterval(): void {
    // تنظيف كل 10 دقائق
    this.cleanupInterval = setInterval(() => {
      this.clearExpired();
    }, 10 * 60 * 1000);

    // السماح للعملية بالإنهاء
    if (this.cleanupInterval.unref) {
      this.cleanupInterval.unref();
    }
  }

  /**
   * إيقاف التنظيف التلقائي
   */
  stopCleanup(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
      logger.info('🛑 Cache cleanup interval stopped');
    }
  }

  /**
   * إعادة تعيين الإحصائيات
   */
  resetStats(): void {
    this.hits = 0;
    this.misses = 0;
    logger.info('📊 Cache stats reset');
  }
}

// Singleton instance
export const aiCache = new AICache(60); // 60 minutes TTL
