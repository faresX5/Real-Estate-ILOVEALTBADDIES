import express, { Request, Response } from 'express';
import { adminService } from '../services/adminService';
import { analyticsService } from '../services/analyticsService';
import { logger } from '../utils/logger';
import { AdminCredentials, UpdateAdminSettingsRequest } from '../types/admin';
import { TimePeriod } from '../types';

const router = express.Router();

/**
 * POST /api/admin/login
 * تسجيل دخول الأدمن
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    const credentials: AdminCredentials = req.body;

    if (!credentials.username || !credentials.password) {
      return res.status(400).json({
        success: false,
        error: 'اسم المستخدم وكلمة المرور مطلوبان'
      });
    }

    const result = await adminService.login(credentials);

    if (result.success) {
      return res.json({
        success: true,
        adminId: result.adminId,
        message: 'تم تسجيل الدخول بنجاح'
      });
    } else {
      return res.status(401).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    logger.error('Error in admin login:', error);
    return res.status(500).json({
      success: false,
      error: 'خطأ في تسجيل الدخول'
    });
  }
});

/**
 * GET /api/admin/info/:adminId
 * الحصول على معلومات الأدمن
 */
router.get('/info/:adminId', async (req: Request, res: Response) => {
  try {
    const adminId = req.params.adminId;
    
    if (!adminId) {
      return res.status(400).json({
        success: false,
        error: 'معرف المستخدم مطلوب'
      });
    }

    const info = await adminService.getAdminInfo(adminId);

    if (!info) {
      return res.status(404).json({
        success: false,
        error: 'المستخدم غير موجود'
      });
    }

    return res.json({
      success: true,
      data: info
    });
  } catch (error) {
    logger.error('Error getting admin info:', error);
    return res.status(500).json({
      success: false,
      error: 'خطأ في الحصول على معلومات المستخدم'
    });
  }
});

/**
 * PUT /api/admin/username
 * تحديث اسم المستخدم
 */
router.put('/username', async (req: Request, res: Response) => {
  try {
    const { adminId, newUsername } = req.body;

    if (!adminId || !newUsername) {
      return res.status(400).json({
        success: false,
        error: 'معرف المستخدم واسم المستخدم الجديد مطلوبان'
      });
    }

    const result = await adminService.updateUsername(adminId, newUsername);

    if (result.success) {
      return res.json({
        success: true,
        message: 'تم تحديث اسم المستخدم بنجاح'
      });
    } else {
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    logger.error('Error updating username:', error);
    return res.status(500).json({
      success: false,
      error: 'خطأ في تحديث اسم المستخدم'
    });
  }
});

/**
 * PUT /api/admin/password
 * تحديث كلمة المرور
 */
router.put('/password', async (req: Request, res: Response) => {
  try {
    const { adminId, currentPassword, newPassword } = req.body;

    if (!adminId || !currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'جميع الحقول مطلوبة'
      });
    }

    const result = await adminService.updatePassword(adminId, currentPassword, newPassword);

    if (result.success) {
      return res.json({
        success: true,
        message: 'تم تحديث كلمة المرور بنجاح'
      });
    } else {
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    logger.error('Error updating password:', error);
    return res.status(500).json({
      success: false,
      error: 'خطأ في تحديث كلمة المرور'
    });
  }
});

/**
 * PUT /api/admin/whatsapp
 * تحديث رقم الواتساب
 */
router.put('/whatsapp', async (req: Request, res: Response) => {
  try {
    const { phoneNumber } = req.body;

    if (!phoneNumber) {
      return res.status(400).json({
        success: false,
        error: 'رقم الهاتف مطلوب'
      });
    }

    const result = await adminService.updateWhatsAppNumber(phoneNumber);

    if (result.success) {
      return res.json({
        success: true,
        message: 'تم تحديث رقم الواتساب بنجاح'
      });
    } else {
      return res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    logger.error('Error updating WhatsApp number:', error);
    return res.status(500).json({
      success: false,
      error: 'خطأ في تحديث رقم الواتساب'
    });
  }
});

/**
 * GET /api/admin/analytics/dashboard
 * الحصول على تحليلات لوحة الأدمن
 */
router.get('/analytics/dashboard', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;

    let period: TimePeriod | undefined;
    if (startDate && endDate) {
      period = {
        start: new Date(startDate as string),
        end: new Date(endDate as string)
      };
    }

    // الحصول على جميع التحليلات
    const [propertyStats, visitorAnalytics, bookingTrends, popularAreas] = await Promise.all([
      analyticsService.getPropertyStats(period),
      analyticsService.getVisitorAnalytics(period),
      analyticsService.getBookingTrends(period),
      analyticsService.getPopularAreas()
    ]);

    return res.json({
      success: true,
      data: {
        propertyStats,
        visitorAnalytics,
        bookingTrends,
        popularAreas,
        generatedAt: new Date()
      }
    });
  } catch (error) {
    logger.error('Error getting admin analytics:', error);
    return res.status(500).json({
      success: false,
      error: 'خطأ في الحصول على التحليلات'
    });
  }
});

export default router;
