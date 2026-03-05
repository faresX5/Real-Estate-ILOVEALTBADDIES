import express from 'express';
import { bookingService } from '../services/bookingService';
import { logger } from '../utils/logger';
import { ApiResponse } from '../types';

const router = express.Router();

/**
 * POST /api/bookings
 * Create a new booking
 */
router.post('/', async (req, res) => {
  try {
    logger.info('📝 POST /api/bookings - Creating new booking', { body: req.body });

    const bookingRequest = req.body;

    if (!bookingRequest) {
      const response: ApiResponse = {
        success: false,
        error: 'Booking request data is required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const result = await bookingService.createBooking(bookingRequest);

    if (!result.success) {
      const response: ApiResponse = {
        success: false,
        error: result.error || 'Failed to create booking',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const response: ApiResponse = {
      success: true,
      data: {
        booking: result.booking,
        whatsappLink: result.whatsappLink
      },
      message: 'Booking created successfully',
      timestamp: new Date().toISOString()
    };

    res.status(201).json(response);
  } catch (error) {
    logger.error('❌ Error creating booking:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * GET /api/bookings/:id
 * Get a booking by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    logger.info(`🔍 GET /api/bookings/${id} - Fetching booking by ID`);

    const booking = await bookingService.getBookingById(id);

    if (!booking) {
      const response: ApiResponse = {
        success: false,
        error: 'Booking not found',
        timestamp: new Date().toISOString()
      };
      return res.status(404).json(response);
    }

    const response: ApiResponse = {
      success: true,
      data: booking,
      message: 'Booking retrieved successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error fetching booking:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * GET /api/bookings/:id/status
 * Track booking status
 */
router.get('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    logger.info(`📊 GET /api/bookings/${id}/status - Tracking booking status`);

    const status = await bookingService.trackBookingStatus(id);

    const response: ApiResponse = {
      success: true,
      data: { status },
      message: 'Booking status retrieved successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error tracking booking status:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * PUT /api/bookings/:id/status
 * Update booking status
 */
router.put('/:id/status', async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;
    logger.info(`🔄 PUT /api/bookings/${id}/status - Updating booking status to: ${status}`);

    if (!status) {
      const response: ApiResponse = {
        success: false,
        error: 'Status is required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const success = await bookingService.updateBookingStatus(id, status);

    const response: ApiResponse = {
      success,
      message: success ? 'Booking status updated successfully' : 'Failed to update booking status',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error updating booking status:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(400).json(response);
  }
});

/**
 * POST /api/bookings/whatsapp-message
 * Generate WhatsApp message for a property and booking
 */
router.post('/whatsapp-message', async (req, res) => {
  try {
    logger.info('📱 POST /api/bookings/whatsapp-message - Generating WhatsApp message', { body: req.body });

    const { property, booking } = req.body;

    if (!property || !booking) {
      const response: ApiResponse = {
        success: false,
        error: 'Property and booking data are required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const message = bookingService.generateWhatsAppMessage(property, booking);

    const response: ApiResponse = {
      success: true,
      data: { message },
      message: 'WhatsApp message generated successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error generating WhatsApp message:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * POST /api/bookings/whatsapp-link
 * Generate WhatsApp link with message
 */
router.post('/whatsapp-link', async (req, res) => {
  try {
    logger.info('🔗 POST /api/bookings/whatsapp-link - Generating WhatsApp link', { body: req.body });

    const { phoneNumber, message } = req.body;

    if (!phoneNumber || !message) {
      const response: ApiResponse = {
        success: false,
        error: 'Phone number and message are required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const whatsappLink = bookingService.generateWhatsAppLink(phoneNumber, message);

    const response: ApiResponse = {
      success: true,
      data: { whatsappLink },
      message: 'WhatsApp link generated successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error generating WhatsApp link:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

export default router;