/**
 * AI Metrics Service - خدمة مقاييس الذكاء الاصطناعي
 * تتبع وتحليل أداء نظام الذكاء الاصطناعي
 */

import { logger } from '../../utils/logger';

/**
 * مقاييس الذكاء الاصطناعي
 */
export interface AIMetrics {
  // الاستخدام
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  
  // Cache
  cacheHits: number;
  cacheMisses: number;
  cacheHitRate: number;
  
  // الأداء
  avgResponseTime: number;
  avgTokensPerRequest: number;
  
  // التكلفة
  totalTokensUsed: number;
  estimatedCost: number;
  costSavings: number;
  
  // المستخدمون
  activeUsers: number;
  usersAtLimit: number;
  
  // الدقة
  avgMatchScore: number;
  avgPropertiesAnalyzed: number;
}

/**
 * طلب مسجل
 */
interface RequestLog {
  userId: string;
  timestamp: Date;
  success: boolean;
  fromCache: boolean;
  responseTime: number;
  tokensUsed?: number;
  propertiesAnalyzed?: number;
  matchScore?: number;
  error?: string;
}

/**
 * AI Metrics Service
 */
export class AIMetricsService {
  private requests: RequestLog[] = [];
  private readonly MAX_LOGS = 10000; // الحد الأقصى للسجلات المحفوظة

  /**
   * تسجيل طلب جديد
   */
  logRequest(log: RequestLog): void {
    this.requests.push(log);
    
    // حذف السجلات القديمة إذا تجاوزنا الحد
    if (this.requests.length > this.MAX_LOGS) {
      this.requests = this.requests.slice(-this.MAX_LOGS);
    }
    
    logger.debug(`📊 Request logged: ${log.userId} - ${log.success ? 'success' : 'failed'}`);
  }

  /**
   * الحصول على المقاييس الحالية
   */
  getMetrics(timeRange?: { start: Date; end: Date }): AIMetrics {
    let filteredRequests = this.requests;
    
    // تطبيق فلتر الوقت إذا وجد
    if (timeRange) {
      filteredRequests = this.requests.filter(r => 
        r.timestamp >= timeRange.start && r.timestamp <= timeRange.end
      );
    }
    
    const totalRequests = filteredRequests.length;
    const successfulRequests = filteredRequests.filter(r => r.success).length;
    const failedRequests = totalRequests - successfulRequests;
    
    const cacheHits = filteredRequests.filter(r => r.fromCache).length;
    const cacheMisses = totalRequests - cacheHits;
    const cacheHitRate = totalRequests > 0 ? cacheHits / totalRequests : 0;
    
    const responseTimes = filteredRequests.map(r => r.responseTime);
    const avgResponseTime = responseTimes.length > 0 
      ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length 
      : 0;
    
    const tokensUsed = filteredRequests
      .filter(r => r.tokensUsed)
      .map(r => r.tokensUsed!);
    const totalTokensUsed = tokensUsed.reduce((a, b) => a + b, 0);
    const avgTokensPerRequest = tokensUsed.length > 0 
      ? totalTokensUsed / tokensUsed.length 
      : 0;
    
    // حساب التكلفة (DeepSeek: ~$0.21 per 1M tokens)
    const estimatedCost = (totalTokensUsed / 1000000) * 0.21;
    
    // حساب التوفير (مقارنة بدون تحسينات: 2300 tokens vs 1050 tokens)
    const tokensWithoutOptimization = filteredRequests.length * 2300;
    const costWithoutOptimization = (tokensWithoutOptimization / 1000000) * 0.21;
    const costSavings = costWithoutOptimization - estimatedCost;
    
    const uniqueUsers = new Set(filteredRequests.map(r => r.userId)).size;
    
    const matchScores = filteredRequests
      .filter(r => r.matchScore)
      .map(r => r.matchScore!);
    const avgMatchScore = matchScores.length > 0 
      ? matchScores.reduce((a, b) => a + b, 0) / matchScores.length 
      : 0;
    
    const propertiesAnalyzed = filteredRequests
      .filter(r => r.propertiesAnalyzed)
      .map(r => r.propertiesAnalyzed!);
    const avgPropertiesAnalyzed = propertiesAnalyzed.length > 0 
      ? propertiesAnalyzed.reduce((a, b) => a + b, 0) / propertiesAnalyzed.length 
      : 0;
    
    return {
      totalRequests,
      successfulRequests,
      failedRequests,
      cacheHits,
      cacheMisses,
      cacheHitRate,
      avgResponseTime,
      avgTokensPerRequest,
      totalTokensUsed,
      estimatedCost,
      costSavings,
      activeUsers: uniqueUsers,
      usersAtLimit: 0, // يمكن حسابه من RateLimiter
      avgMatchScore,
      avgPropertiesAnalyzed
    };
  }

  /**
   * الحصول على مقاييس يومية
   */
  getDailyMetrics(): AIMetrics {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);
    
    return this.getMetrics({ start: today, end: tomorrow });
  }

  /**
   * الحصول على مقاييس أسبوعية
   */
  getWeeklyMetrics(): AIMetrics {
    const weekAgo = new Date();
    weekAgo.setDate(weekAgo.getDate() - 7);
    
    return this.getMetrics({ start: weekAgo, end: new Date() });
  }

  /**
   * الحصول على مقاييس شهرية
   */
  getMonthlyMetrics(): AIMetrics {
    const monthAgo = new Date();
    monthAgo.setMonth(monthAgo.getMonth() - 1);
    
    return this.getMetrics({ start: monthAgo, end: new Date() });
  }

  /**
   * إعادة تعيين المقاييس
   */
  resetMetrics(): void {
    this.requests = [];
    logger.info('🔄 Metrics reset');
  }

  /**
   * الحصول على أفضل المستخدمين
   */
  getTopUsers(limit: number = 10): Array<{ userId: string; requestCount: number }> {
    const userCounts = new Map<string, number>();
    
    this.requests.forEach(r => {
      userCounts.set(r.userId, (userCounts.get(r.userId) || 0) + 1);
    });
    
    return Array.from(userCounts.entries())
      .map(([userId, requestCount]) => ({ userId, requestCount }))
      .sort((a, b) => b.requestCount - a.requestCount)
      .slice(0, limit);
  }

  /**
   * الحصول على معدل الأخطاء
   */
  getErrorRate(): number {
    if (this.requests.length === 0) return 0;
    const errors = this.requests.filter(r => !r.success).length;
    return errors / this.requests.length;
  }
}

// Export singleton instance
export const aiMetricsService = new AIMetricsService();
