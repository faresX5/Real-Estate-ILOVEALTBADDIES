/**
 * Optimized AI Service - الخدمة المنسقة الرئيسية
 * تنسق جميع مكونات نظام الذكاء الاصطناعي المحسّن
 */

import { ContentGuard } from './ContentGuard';
import { RateLimiter } from './RateLimiter';
import { IntentAnalyzer, UserIntent } from './IntentAnalyzer';
import { AICache } from './AICache';
import { SmartDatabaseFilter } from './SmartDatabaseFilter';
import { DataCompressor } from './DataCompressor';
import { EnhancedDeepSeekClient } from './EnhancedDeepSeekClient';
import { ResponseParser, PropertySuggestion } from './ResponseParser';
import { logger } from '../../utils/logger';

/**
 * استجابة الخدمة
 */
export interface AIServiceResponse {
  success: boolean;
  suggestions?: PropertySuggestion[];
  error?: string;
  fromCache?: boolean;
  propertiesAnalyzed?: number;
  tokensUsed?: number;
  responseTime?: number;
  intent?: UserIntent;
}

/**
 * Optimized AI Service
 */
export class OptimizedAIService {
  private contentGuard: ContentGuard;
  private rateLimiter: RateLimiter;
  private intentAnalyzer: IntentAnalyzer;
  private cache: AICache;
  private dbFilter: SmartDatabaseFilter;
  private compressor: DataCompressor;
  private deepseekClient: EnhancedDeepSeekClient;
  private parser: ResponseParser;

  constructor() {
    this.contentGuard = new ContentGuard();
    this.rateLimiter = new RateLimiter(15); // 15 رسالة يومياً
    this.intentAnalyzer = new IntentAnalyzer();
    this.cache = new AICache(60); // 60 دقيقة TTL
    this.dbFilter = new SmartDatabaseFilter();
    this.compressor = new DataCompressor();
    this.deepseekClient = new EnhancedDeepSeekClient();
    this.parser = new ResponseParser();

    logger.info('🚀 Optimized AI Service initialized');
  }

  /**
   * الدالة الرئيسية: الحصول على اقتراحات ذكية
   */
  async getSmartSuggestions(
    userId: string,
    message: string
  ): Promise<AIServiceResponse> {
    const startTime = Date.now();

    try {
      logger.info(`📨 New AI request from user: ${userId}`);

      // ========== الخطوة 1: Content Guard ==========
      if (!this.contentGuard.isRealEstateRelated(message)) {
        logger.warn(`⚠️ Non-real-estate message rejected: "${message.substring(0, 50)}..."`);
        return {
          success: false,
          error: this.contentGuard.getWarningMessage(),
          responseTime: Date.now() - startTime
        };
      }

      // ========== الخطوة 2: Rate Limiter ==========
      const limitCheck = await this.rateLimiter.checkLimit(userId);
      if (!limitCheck.allowed) {
        logger.warn(`⚠️ Rate limit exceeded for user: ${userId} (${limitCheck.current}/${limitCheck.limit})`);
        return {
          success: false,
          error: `لقد وصلت إلى الحد اليومي (${limitCheck.limit} رسالة). يمكنك المتابعة في ${limitCheck.resetAt.toLocaleTimeString('ar-SY', { hour: '2-digit', minute: '2-digit' })}`,
          responseTime: Date.now() - startTime
        };
      }

      // ========== الخطوة 3: Intent Analysis ==========
      const intent = this.intentAnalyzer.analyze(message);
      logger.info(`🎯 Intent analyzed:`, {
        type: intent.type,
        location: intent.location,
        propertyType: intent.propertyType,
        bedrooms: intent.bedrooms,
        priceRange: intent.priceRange
      });

      // ========== الخطوة 4: Cache Check ==========
      const cached = this.cache.get(intent);
      if (cached) {
        logger.info(`✅ Cache HIT - returning cached result`);
        await this.rateLimiter.incrementUsage(userId, {
          intent,
          propertiesFound: cached.length,
          fromCache: true
        });
        
        return {
          success: true,
          suggestions: cached,
          fromCache: true,
          responseTime: Date.now() - startTime,
          intent
        };
      }

      logger.info(`❌ Cache MISS - fetching from database`);

      // ========== الخطوة 5: Smart Database Filter ==========
      const properties = await this.dbFilter.getRelevantProperties(intent);
      
      if (properties.length === 0) {
        logger.warn(`⚠️ No properties found matching criteria`);
        return {
          success: false,
          error: 'لم نجد عقارات مطابقة لمعاييرك. جرب معايير أخرى أو تواصل معنا مباشرة.',
          responseTime: Date.now() - startTime,
          intent
        };
      }

      logger.info(`📊 Found ${properties.length} matching properties`);

      // ========== الخطوة 6: Data Compression ==========
      const compactProperties = this.compressor.compress(properties);
      const compressionStats = this.compressor.getCompressionStats(properties, compactProperties);
      logger.info(`📦 Data compressed: ${compressionStats.savingsPercent}% savings`);

      // ========== الخطوة 7: DeepSeek API Call ==========
      const aiResponse = await this.deepseekClient.generateSmartSuggestions(
        intent,
        compactProperties
      );

      // ========== الخطوة 8: Response Parsing ==========
      const suggestions = this.parser.parse(aiResponse, properties);
      
      if (suggestions.length === 0) {
        logger.warn(`⚠️ No valid suggestions parsed from AI response`);
        // استخدام آلية احتياطية: إرجاع أول 3 عقارات
        const fallbackSuggestions: PropertySuggestion[] = properties.slice(0, 3).map((p, i) => ({
          property: p,
          reason: 'عقار مناسب لمعاييرك',
          matchScore: 95 - (i * 5)
        }));
        
        return {
          success: true,
          suggestions: fallbackSuggestions,
          fromCache: false,
          propertiesAnalyzed: properties.length,
          responseTime: Date.now() - startTime,
          intent
        };
      }

      logger.info(`✅ Parsed ${suggestions.length} suggestions from AI response`);

      // ========== الخطوة 9: Cache Store ==========
      this.cache.set(intent, suggestions);
      logger.info(`💾 Suggestions cached for future requests`);

      // ========== الخطوة 10: Increment Usage ==========
      await this.rateLimiter.incrementUsage(userId, {
        intent,
        propertiesFound: properties.length,
        fromCache: false
      });

      const responseTime = Date.now() - startTime;
      logger.info(`✅ Request completed successfully in ${responseTime}ms`);

      return {
        success: true,
        suggestions,
        fromCache: false,
        propertiesAnalyzed: properties.length,
        responseTime,
        intent
      };

    } catch (error: any) {
      const responseTime = Date.now() - startTime;
      logger.error(`❌ Error in OptimizedAIService:`, error);

      return {
        success: false,
        error: 'حدث خطأ أثناء معالجة طلبك. يرجى المحاولة مرة أخرى.',
        responseTime
      };
    }
  }

  /**
   * الحصول على إحصائيات الاستخدام للمستخدم
   */
  async getUserUsageStats(userId: string): Promise<{
    current: number;
    limit: number;
    remaining: number;
    resetAt: Date;
  }> {
    const limitCheck = await this.rateLimiter.checkLimit(userId);
    return {
      current: limitCheck.current,
      limit: limitCheck.limit,
      remaining: limitCheck.remaining,
      resetAt: limitCheck.resetAt
    };
  }

  /**
   * إحصائيات الـ Cache
   */
  getCacheStats() {
    return this.cache.getStats();
  }

  /**
   * مسح الـ Cache
   */
  clearCache() {
    this.cache.clear();
    logger.info('🗑️ Cache cleared');
  }

  /**
   * إعادة تعيين استخدام المستخدم (للإدارة فقط)
   */
  async resetUserUsage(userId: string) {
    await this.rateLimiter.resetUsage(userId);
    logger.info(`🔄 Usage reset for user: ${userId}`);
  }

  /**
   * إيقاف الخدمة وتنظيف الموارد
   */
  shutdown() {
    this.cache.stopCleanup();
    this.rateLimiter.stopCleanup();
    logger.info('🛑 Optimized AI Service shutdown');
  }
}

// Export singleton instance
export const optimizedAIService = new OptimizedAIService();
