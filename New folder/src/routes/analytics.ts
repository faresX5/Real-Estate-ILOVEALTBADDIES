import express from 'express';
import { analyticsService } from '../services/analyticsService';
import { logger } from '../utils/logger';
import { ApiResponse } from '../types';

const router = express.Router();

/**
 * GET /api/analytics/properties
 * Get property statistics
 */
router.get('/properties', async (req, res) => {
  try {
    logger.info('📊 GET /api/analytics/properties - Getting property statistics', { query: req.query });

    // Parse optional time period from query parameters
    let period;
    if (req.query.startDate && req.query.endDate) {
      period = {
        start: new Date(req.query.startDate as string),
        end: new Date(req.query.endDate as string)
      };

      // Validate dates
      if (isNaN(period.start.getTime()) || isNaN(period.end.getTime())) {
        const response: ApiResponse = {
          success: false,
          error: 'Invalid date format. Use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)',
          timestamp: new Date().toISOString()
        };
        return res.status(400).json(response);
      }

      if (period.start >= period.end) {
        const response: ApiResponse = {
          success: false,
          error: 'Start date must be before end date',
          timestamp: new Date().toISOString()
        };
        return res.status(400).json(response);
      }
    }

    const statistics = await analyticsService.getPropertyStats(period);

    const response: ApiResponse = {
      success: true,
      data: statistics,
      message: 'Property statistics retrieved successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error getting property statistics:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * GET /api/analytics/popular-areas
 * Get popular areas analysis
 */
router.get('/popular-areas', async (req, res) => {
  try {
    logger.info('🏙️ GET /api/analytics/popular-areas - Getting popular areas');

    const popularAreas = await analyticsService.getPopularAreas();

    const response: ApiResponse = {
      success: true,
      data: popularAreas,
      message: 'Popular areas retrieved successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error getting popular areas:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * GET /api/analytics/visitors
 * Get visitor analytics
 */
router.get('/visitors', async (req, res) => {
  try {
    logger.info('👥 GET /api/analytics/visitors - Getting visitor analytics', { query: req.query });

    // Parse optional time period from query parameters
    let period;
    if (req.query.startDate && req.query.endDate) {
      period = {
        start: new Date(req.query.startDate as string),
        end: new Date(req.query.endDate as string)
      };

      // Validate dates
      if (isNaN(period.start.getTime()) || isNaN(period.end.getTime())) {
        const response: ApiResponse = {
          success: false,
          error: 'Invalid date format. Use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)',
          timestamp: new Date().toISOString()
        };
        return res.status(400).json(response);
      }
    }

    const visitorAnalytics = await analyticsService.getVisitorAnalytics(period);

    const response: ApiResponse = {
      success: true,
      data: visitorAnalytics,
      message: 'Visitor analytics retrieved successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error getting visitor analytics:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * GET /api/analytics/booking-trends
 * Get booking trends analysis
 */
router.get('/booking-trends', async (req, res) => {
  try {
    logger.info('📈 GET /api/analytics/booking-trends - Getting booking trends', { query: req.query });

    // Parse optional time period from query parameters
    let period;
    if (req.query.startDate && req.query.endDate) {
      period = {
        start: new Date(req.query.startDate as string),
        end: new Date(req.query.endDate as string)
      };

      // Validate dates
      if (isNaN(period.start.getTime()) || isNaN(period.end.getTime())) {
        const response: ApiResponse = {
          success: false,
          error: 'Invalid date format. Use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)',
          timestamp: new Date().toISOString()
        };
        return res.status(400).json(response);
      }
    }

    const bookingTrends = await analyticsService.getBookingTrends(period);

    const response: ApiResponse = {
      success: true,
      data: bookingTrends,
      message: 'Booking trends retrieved successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error getting booking trends:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * POST /api/analytics/report
 * Generate comprehensive analytics report
 */
router.post('/report', async (req, res) => {
  try {
    logger.info('📋 POST /api/analytics/report - Generating analytics report', { body: req.body });

    const { startDate, endDate } = req.body;

    if (!startDate || !endDate) {
      const response: ApiResponse = {
        success: false,
        error: 'Start date and end date are required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const period = {
      start: new Date(startDate),
      end: new Date(endDate)
    };

    // Validate dates
    if (isNaN(period.start.getTime()) || isNaN(period.end.getTime())) {
      const response: ApiResponse = {
        success: false,
        error: 'Invalid date format. Use ISO 8601 format (YYYY-MM-DDTHH:mm:ss.sssZ)',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    if (period.start >= period.end) {
      const response: ApiResponse = {
        success: false,
        error: 'Start date must be before end date',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const report = await analyticsService.generateReport(period);

    const response: ApiResponse = {
      success: true,
      data: report,
      message: 'Analytics report generated successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error generating analytics report:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * GET /api/analytics/dashboard
 * Get dashboard summary data
 */
router.get('/dashboard', async (req, res) => {
  try {
    logger.info('📊 GET /api/analytics/dashboard - Getting dashboard data');

    // Get data for the last 30 days
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - 30);

    const period = { start: startDate, end: endDate };

    // Get all analytics data in parallel
    const [propertyStats, visitorAnalytics, bookingTrends, popularAreas] = await Promise.all([
      analyticsService.getPropertyStats(period),
      analyticsService.getVisitorAnalytics(period),
      analyticsService.getBookingTrends(period),
      analyticsService.getPopularAreas()
    ]);

    const dashboardData = {
      period,
      summary: {
        totalProperties: propertyStats.totalProperties,
        totalVisits: propertyStats.totalVisits,
        totalBookings: propertyStats.totalBookings,
        conversionRate: propertyStats.conversionRate,
        uniqueVisitors: visitorAnalytics.uniqueVisitors,
        averageSessionDuration: visitorAnalytics.averageSessionDuration,
        bounceRate: visitorAnalytics.bounceRate
      },
      popularProperties: propertyStats.popularProperties.slice(0, 5),
      popularAreas: popularAreas.slice(0, 5),
      monthlyTrends: bookingTrends.monthlyTrends,
      bookingsByType: bookingTrends.bookingsByType,
      bookingsByStatus: bookingTrends.bookingsByStatus
    };

    const response: ApiResponse = {
      success: true,
      data: dashboardData,
      message: 'Dashboard data retrieved successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error getting dashboard data:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

export default router;