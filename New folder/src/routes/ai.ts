/**
 * AI Routes - مسارات الذكاء الاصطناعي
 * توفر واجهات برمجية للتفاعل مع نظام الذكاء الاصطناعي المحسّن
 */

import { Router, Request, Response } from 'express';
import { optimizedAIService } from '../services/ai';
import { aiMetricsService } from '../services/ai/AIMetricsService';
import { authenticateToken } from '../middleware/auth';
import { logger } from '../utils/logger';

const router = Router();

/**
 * POST /api/ai/chat
 * إرسال رسالة للذكاء الاصطناعي والحصول على اقتراحات عقارية
 */
router.post('/chat', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { message } = req.body;
    const userId = (req as any).user?.uid;

    // Validation
    if (!message || typeof message !== 'string') {
      return res.status(400).json({
        success: false,
        error: 'الرجاء إدخال رسالة صحيحة'
      });
    }

    if (message.length > 500) {
      return res.status(400).json({
        success: false,
        error: 'الرسالة طويلة جداً (الحد الأقصى 500 حرف)'
      });
    }

    if (!userId) {
      return res.status(401).json({
        success: false,
        error: 'يجب تسجيل الدخول أولاً'
      });
    }

    logger.info(`📨 AI chat request from user: ${userId}`);

    // Get smart suggestions
    const response = await optimizedAIService.getSmartSuggestions(userId, message);

    // Log metrics
    if (response.success) {
      aiMetricsService.logRequest({
        userId,
        timestamp: new Date(),
        success: true,
        fromCache: response.fromCache || false,
        responseTime: response.responseTime || 0,
        ...(response.tokensUsed !== undefined && { tokensUsed: response.tokensUsed }),
        ...(response.propertiesAnalyzed !== undefined && { propertiesAnalyzed: response.propertiesAnalyzed }),
        ...(response.suggestions?.[0]?.matchScore !== undefined && { matchScore: response.suggestions[0].matchScore })
      });
    } else {
      aiMetricsService.logRequest({
        userId,
        timestamp: new Date(),
        success: false,
        fromCache: false,
        responseTime: response.responseTime || 0,
        ...(response.error && { error: response.error })
      });
    }

    // Return response
    return res.json(response);

  } catch (error: any) {
    logger.error('❌ Error in AI chat endpoint:', error);
    return res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء معالجة طلبك. يرجى المحاولة مرة أخرى.'
    });
  }
});

/**
 * GET /api/ai/usage/:userId
 * الحصول على إحصائيات استخدام المستخدم
 */
router.get('/usage/:userId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const requestingUserId = (req as any).user?.uid;

    // Check authorization
    if (requestingUserId !== userId && (req as any).user?.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'غير مصرح لك بعرض هذه المعلومات'
      });
    }

    // Get usage stats
    const stats = await optimizedAIService.getUserUsageStats(userId!);

    return res.json({
      success: true,
      usage: stats
    });

  } catch (error: any) {
    logger.error('❌ Error in AI usage endpoint:', error);
    return res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب الإحصائيات'
    });
  }
});

/**
 * GET /api/ai/status
 * الحصول على حالة نظام الذكاء الاصطناعي
 */
router.get('/status', async (req: Request, res: Response) => {
  try {
    const cacheStats = optimizedAIService.getCacheStats();

    return res.json({
      success: true,
      status: 'operational',
      cache: cacheStats,
      timestamp: new Date().toISOString()
    });

  } catch (error: any) {
    logger.error('❌ Error in AI status endpoint:', error);
    return res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب الحالة'
    });
  }
});

/**
 * DELETE /api/ai/cache
 * مسح الـ Cache (للإدارة فقط)
 */
router.delete('/cache', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userRole = (req as any).user?.role;

    // Check admin authorization
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'غير مصرح لك بتنفيذ هذا الإجراء'
      });
    }

    optimizedAIService.clearCache();

    logger.info('🗑️ Cache cleared by admin');

    return res.json({
      success: true,
      message: 'تم مسح الـ Cache بنجاح'
    });

  } catch (error: any) {
    logger.error('❌ Error in AI cache clear endpoint:', error);
    return res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء مسح الـ Cache'
    });
  }
});

/**
 * POST /api/ai/reset-usage/:userId
 * إعادة تعيين استخدام المستخدم (للإدارة فقط)
 */
router.post('/reset-usage/:userId', authenticateToken, async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const userRole = (req as any).user?.role;

    // Check admin authorization
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'غير مصرح لك بتنفيذ هذا الإجراء'
      });
    }

    await optimizedAIService.resetUserUsage(userId!);

    logger.info(`🔄 Usage reset for user: ${userId} by admin`);

    return res.json({
      success: true,
      message: 'تم إعادة تعيين الاستخدام بنجاح'
    });

  } catch (error: any) {
    logger.error('❌ Error in AI reset usage endpoint:', error);
    return res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء إعادة تعيين الاستخدام'
    });
  }
});

/**
 * GET /api/ai/metrics
 * الحصول على مقاييس النظام (للإدارة فقط)
 */
router.get('/metrics', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userRole = (req as any).user?.role;

    // Check admin authorization
    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'غير مصرح لك بعرض هذه المعلومات'
      });
    }

    const metrics = aiMetricsService.getMetrics();

    return res.json({
      success: true,
      metrics
    });

  } catch (error: any) {
    logger.error('❌ Error in AI metrics endpoint:', error);
    return res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب المقاييس'
    });
  }
});

/**
 * GET /api/ai/metrics/daily
 * الحصول على مقاييس اليوم (للإدارة فقط)
 */
router.get('/metrics/daily', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userRole = (req as any).user?.role;

    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'غير مصرح لك بعرض هذه المعلومات'
      });
    }

    const metrics = aiMetricsService.getDailyMetrics();

    return res.json({
      success: true,
      metrics,
      period: 'daily'
    });

  } catch (error: any) {
    logger.error('❌ Error in AI daily metrics endpoint:', error);
    return res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب المقاييس اليومية'
    });
  }
});

/**
 * GET /api/ai/metrics/weekly
 * الحصول على مقاييس الأسبوع (للإدارة فقط)
 */
router.get('/metrics/weekly', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userRole = (req as any).user?.role;

    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'غير مصرح لك بعرض هذه المعلومات'
      });
    }

    const metrics = aiMetricsService.getWeeklyMetrics();

    return res.json({
      success: true,
      metrics,
      period: 'weekly'
    });

  } catch (error: any) {
    logger.error('❌ Error in AI weekly metrics endpoint:', error);
    return res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب المقاييس الأسبوعية'
    });
  }
});

/**
 * GET /api/ai/metrics/top-users
 * الحصول على أكثر المستخدمين نشاطاً (للإدارة فقط)
 */
router.get('/metrics/top-users', authenticateToken, async (req: Request, res: Response) => {
  try {
    const userRole = (req as any).user?.role;

    if (userRole !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'غير مصرح لك بعرض هذه المعلومات'
      });
    }

    const limit = parseInt(req.query.limit as string) || 10;
    const topUsers = aiMetricsService.getTopUsers(limit);

    return res.json({
      success: true,
      topUsers
    });

  } catch (error: any) {
    logger.error('❌ Error in AI top users endpoint:', error);
    return res.status(500).json({
      success: false,
      error: 'حدث خطأ أثناء جلب أفضل المستخدمين'
    });
  }
});

export default router;
