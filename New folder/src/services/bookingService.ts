import {
  Booking,
  BookingRequest,
  BookingResult,
  BookingStatus,
  BookingType,
  Property,
  PropertyStatus
} from '../types';
import { databaseService } from './database';
import { propertyService } from './propertyService';
import { adminService } from './adminService';
import { logger } from '../utils/logger';
import admin from 'firebase-admin';

/**
 * Booking Service Implementation
 * Handles property booking operations and WhatsApp integration
 * Implements booking creation, status tracking, and WhatsApp message generation
 */
export class BookingService {
  private static instance: BookingService;
  private readonly collectionName = 'bookings';

  private constructor() {}

  /**
   * Get singleton instance of BookingService
   */
  public static getInstance(): BookingService {
    if (!BookingService.instance) {
      BookingService.instance = new BookingService();
    }
    return BookingService.instance;
  }

  /**
   * Create a new booking
   * @param bookingRequest - Booking request data
   * @returns Promise<BookingResult> - Booking result with WhatsApp link
   */
  public async createBooking(bookingRequest: BookingRequest): Promise<BookingResult> {
    try {
      logger.info('📝 Creating new booking', { 
        propertyId: bookingRequest.propertyId,
        customerName: bookingRequest.customerInfo.name,
        bookingType: bookingRequest.bookingType
      });

      // Validate booking request
      this.validateBookingRequest(bookingRequest);

      // Check if property exists and is available
      const property = await propertyService.getPropertyById(bookingRequest.propertyId);
      if (!property) {
        return {
          success: false,
          error: `Property not found: ${bookingRequest.propertyId}`
        };
      }

      if (property.status !== PropertyStatus.ACTIVE) {
        return {
          success: false,
          error: 'Property is not available for booking'
        };
      }

      // Create booking document
      const db = databaseService.getDatabase();
      const now = new Date();
      
      const bookingDoc = {
        propertyId: bookingRequest.propertyId,
        customerInfo: bookingRequest.customerInfo,
        bookingType: bookingRequest.bookingType,
        preferredDate: bookingRequest.preferredDate || null,
        message: bookingRequest.message || '',
        status: BookingStatus.PENDING,
        whatsappLinkGenerated: false,
        createdAt: now
      };

      // Save booking to database
      const docRef = await db.collection(this.collectionName).add(bookingDoc);
      
      // Generate WhatsApp message and link
      const whatsappMessage = this.generateWhatsAppMessage(property, bookingRequest);
      
      // Get WhatsApp number from admin settings
      const whatsappNumber = await adminService.getWhatsAppNumber();
      const whatsappLink = this.generateWhatsAppLink(
        whatsappNumber,
        whatsappMessage
      );

      // Update booking with WhatsApp link generated flag
      await docRef.update({
        whatsappLinkGenerated: true
      });

      // Create booking object
      const booking: Booking = {
        id: docRef.id,
        propertyId: bookingDoc.propertyId,
        customerInfo: bookingDoc.customerInfo,
        bookingType: bookingDoc.bookingType,
        ...(bookingDoc.preferredDate && { preferredDate: bookingDoc.preferredDate }),
        message: bookingDoc.message,
        status: bookingDoc.status,
        whatsappLinkGenerated: true,
        createdAt: bookingDoc.createdAt
      };

      logger.info(`✅ Booking created successfully: ${booking.id}`);

      return {
        success: true,
        booking,
        whatsappLink
      };

    } catch (error) {
      logger.error('❌ Error creating booking:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      };
    }
  }

  /**
   * Generate WhatsApp message for property booking
   * Implements the algorithm from the design document
   * @param property - Property details
   * @param booking - Booking request
   * @returns Formatted WhatsApp message
   */
  public generateWhatsAppMessage(property: Property, booking: BookingRequest): string {
    try {
      logger.info(`📱 Generating WhatsApp message for property: ${property.id}`);

      // Build message components
      const propertyDetails = this.formatPropertyDetails(property);
      const customerInfo = this.formatCustomerInfo(booking.customerInfo);
      const bookingInfo = this.formatBookingInfo(booking);

      // Build final message
      const message = this.buildMessage(propertyDetails, customerInfo, bookingInfo);

      // Check message length limit (WhatsApp limit is ~4096 characters)
      const WHATSAPP_MESSAGE_LIMIT = 4000; // Leave some buffer
      let finalMessage = message;

      if (message.length > WHATSAPP_MESSAGE_LIMIT) {
        finalMessage = this.truncateMessage(message, WHATSAPP_MESSAGE_LIMIT);
        logger.warn(`⚠️ Message truncated from ${message.length} to ${finalMessage.length} characters`);
      }

      logger.info(`✅ WhatsApp message generated (${finalMessage.length} characters)`);
      return finalMessage;

    } catch (error) {
      logger.error('❌ Error generating WhatsApp message:', error);
      
      // Return fallback message
      return this.generateFallbackMessage(property, booking);
    }
  }

  /**
   * Generate WhatsApp link with pre-filled message
   * @param phoneNumber - WhatsApp phone number
   * @param message - Pre-filled message
   * @returns WhatsApp link URL
   */
  public generateWhatsAppLink(phoneNumber: string, message: string): string {
    try {
      // Clean phone number (remove spaces, dashes, etc.)
      const cleanPhoneNumber = phoneNumber.replace(/[\s\-\(\)]/g, '');
      
      // Ensure phone number starts with country code
      const formattedPhoneNumber = cleanPhoneNumber.startsWith('+') 
        ? cleanPhoneNumber.substring(1)
        : cleanPhoneNumber;

      // Encode message for URL
      const encodedMessage = encodeURIComponent(message);

      // Generate WhatsApp link
      const whatsappLink = `https://wa.me/${formattedPhoneNumber}?text=${encodedMessage}`;

      logger.info(`✅ WhatsApp link generated for: ${phoneNumber}`);
      return whatsappLink;

    } catch (error) {
      logger.error('❌ Error generating WhatsApp link:', error);
      
      // Return fallback link
      return `https://wa.me/966500000000?text=${encodeURIComponent('مرحباً، أرغب في الاستفسار عن العقار')}`;
    }
  }

  /**
   * Track booking status
   * @param bookingId - Booking ID
   * @returns Promise<BookingStatus> - Current booking status
   */
  public async trackBookingStatus(bookingId: string): Promise<BookingStatus> {
    try {
      logger.info(`🔍 Tracking booking status: ${bookingId}`);

      if (!bookingId || typeof bookingId !== 'string') {
        throw new Error('Booking ID is required and must be a string');
      }

      const db = databaseService.getDatabase();
      const doc = await db.collection(this.collectionName).doc(bookingId).get();

      if (!doc.exists) {
        throw new Error(`Booking not found: ${bookingId}`);
      }

      const data = doc.data();
      const status = data?.status || BookingStatus.PENDING;

      logger.info(`✅ Booking status retrieved: ${status}`);
      return status;

    } catch (error) {
      logger.error(`❌ Error tracking booking status ${bookingId}:`, error);
      throw new Error(`Failed to track booking status: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get booking by ID
   * @param bookingId - Booking ID
   * @returns Promise<Booking | null> - Booking or null if not found
   */
  public async getBookingById(bookingId: string): Promise<Booking | null> {
    try {
      logger.info(`🔍 Fetching booking by ID: ${bookingId}`);

      if (!bookingId || typeof bookingId !== 'string') {
        throw new Error('Booking ID is required and must be a string');
      }

      const db = databaseService.getDatabase();
      const doc = await db.collection(this.collectionName).doc(bookingId).get();

      if (!doc.exists) {
        logger.info(`📭 Booking not found: ${bookingId}`);
        return null;
      }

      const data = doc.data();
      if (!data) {
        logger.warn(`⚠️ Booking document exists but has no data: ${bookingId}`);
        return null;
      }

      const booking = this.mapFirestoreToBooking(doc.id, data);
      logger.info(`✅ Retrieved booking: ${booking.id}`);
      
      return booking;

    } catch (error) {
      logger.error(`❌ Error fetching booking ${bookingId}:`, error);
      throw new Error(`Failed to fetch booking: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Update booking status
   * @param bookingId - Booking ID
   * @param status - New status
   * @returns Promise<boolean> - Success status
   */
  public async updateBookingStatus(bookingId: string, status: BookingStatus): Promise<boolean> {
    try {
      logger.info(`🔄 Updating booking status: ${bookingId} -> ${status}`);

      if (!bookingId || typeof bookingId !== 'string') {
        throw new Error('Booking ID is required and must be a string');
      }

      if (!Object.values(BookingStatus).includes(status)) {
        throw new Error('Invalid booking status');
      }

      const db = databaseService.getDatabase();
      const docRef = db.collection(this.collectionName).doc(bookingId);
      
      // Check if booking exists
      const doc = await docRef.get();
      if (!doc.exists) {
        throw new Error(`Booking not found: ${bookingId}`);
      }

      // Update status
      await docRef.update({
        status,
        updatedAt: new Date()
      });

      logger.info(`✅ Booking status updated successfully: ${bookingId}`);
      return true;

    } catch (error) {
      logger.error(`❌ Error updating booking status ${bookingId}:`, error);
      throw new Error(`Failed to update booking status: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ================================
  // Private Helper Methods
  // ================================

  /**
   * Validate booking request
   * @param request - Booking request to validate
   */
  private validateBookingRequest(request: BookingRequest): void {
    if (!request.propertyId || typeof request.propertyId !== 'string') {
      throw new Error('Property ID is required and must be a string');
    }

    if (!request.customerInfo) {
      throw new Error('Customer information is required');
    }

    if (!request.customerInfo.name || request.customerInfo.name.trim().length === 0) {
      throw new Error('Customer name is required');
    }

    if (!request.customerInfo.phoneNumber || request.customerInfo.phoneNumber.trim().length === 0) {
      throw new Error('Customer phone number is required');
    }

    // Validate phone number format (basic validation)
    const phoneRegex = /^[\+]?[0-9\s\-\(\)]{10,15}$/;
    if (!phoneRegex.test(request.customerInfo.phoneNumber)) {
      throw new Error('Invalid phone number format');
    }

    if (!request.bookingType || !Object.values(BookingType).includes(request.bookingType)) {
      throw new Error('Valid booking type is required');
    }

    // Validate email if provided
    if (request.customerInfo.email) {
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(request.customerInfo.email)) {
        throw new Error('Invalid email format');
      }
    }
  }

  /**
   * Format property details for WhatsApp message
   * @param property - Property to format
   * @returns Formatted property details
   */
  private formatPropertyDetails(property: Property): string {
    const parts = [];

    // Property title and ID
    parts.push(`🏠 *${property.title}*`);
    parts.push(`📋 رقم العقار: ${property.id}`);

    // Price information
    if (property.price && property.currency) {
      parts.push(`💰 السعر: ${property.price.toLocaleString()} ${property.currency}`);
    } else if (property.rentDetails?.monthlyRent) {
      parts.push(`💰 الإيجار الشهري: ${property.rentDetails.monthlyRent.toLocaleString()} ريال`);
    }

    // Location
    if (property.location) {
      parts.push(`📍 الموقع: ${property.location.area}, ${property.location.city}`);
    }

    // Specifications
    if (property.specifications) {
      const specs = property.specifications;
      parts.push(`🏡 المواصفات: ${specs.bedrooms} غرف نوم، ${specs.bathrooms} حمامات، ${specs.area} م²`);
    }

    // Features (first 3)
    if (property.features && property.features.length > 0) {
      const featuresText = property.features.slice(0, 3).join('، ');
      parts.push(`✨ المميزات: ${featuresText}`);
    }

    return parts.join('\n');
  }

  /**
   * Format customer information for WhatsApp message
   * @param customerInfo - Customer info to format
   * @returns Formatted customer information
   */
  private formatCustomerInfo(customerInfo: any): string {
    const parts = [];

    parts.push(`👤 *معلومات العميل:*`);
    parts.push(`الاسم: ${customerInfo.name}`);
    parts.push(`الهاتف: ${customerInfo.phoneNumber}`);
    
    if (customerInfo.email) {
      parts.push(`البريد الإلكتروني: ${customerInfo.email}`);
    }

    return parts.join('\n');
  }

  /**
   * Format booking information for WhatsApp message
   * @param booking - Booking info to format
   * @returns Formatted booking information
   */
  private formatBookingInfo(booking: BookingRequest): string {
    const parts = [];

    parts.push(`📅 *تفاصيل الحجز:*`);
    
    // Booking type in Arabic
    const bookingTypeArabic = {
      [BookingType.VIEWING]: 'طلب زيارة',
      [BookingType.INQUIRY]: 'استفسار',
      [BookingType.PURCHASE]: 'طلب شراء',
      [BookingType.RENT]: 'طلب إيجار'
    };
    
    parts.push(`نوع الطلب: ${bookingTypeArabic[booking.bookingType]}`);

    if (booking.preferredDate) {
      const dateStr = booking.preferredDate.toLocaleDateString('ar-SA');
      parts.push(`التاريخ المفضل: ${dateStr}`);
    }

    if (booking.message && booking.message.trim().length > 0) {
      parts.push(`رسالة إضافية: ${booking.message}`);
    }

    return parts.join('\n');
  }

  /**
   * Build final WhatsApp message
   * @param propertyDetails - Formatted property details
   * @param customerInfo - Formatted customer info
   * @param bookingInfo - Formatted booking info
   * @returns Complete message
   */
  private buildMessage(propertyDetails: string, customerInfo: string, bookingInfo: string): string {
    const parts = [];

    parts.push('🏡 *طلب حجز عقار جديد*');
    parts.push('');
    parts.push(propertyDetails);
    parts.push('');
    parts.push(customerInfo);
    parts.push('');
    parts.push(bookingInfo);
    parts.push('');
    parts.push('📞 يرجى التواصل مع العميل في أقرب وقت ممكن.');
    parts.push('');
    parts.push(`⏰ تم إرسال الطلب في: ${new Date().toLocaleString('ar-SA')}`);

    return parts.join('\n');
  }

  /**
   * Truncate message to fit WhatsApp limit
   * @param message - Original message
   * @param limit - Character limit
   * @returns Truncated message
   */
  private truncateMessage(message: string, limit: number): string {
    if (message.length <= limit) {
      return message;
    }

    const truncated = message.substring(0, limit - 50); // Leave space for truncation notice
    const lastNewline = truncated.lastIndexOf('\n');
    
    // Try to truncate at a natural break point
    const finalMessage = lastNewline > limit * 0.8 
      ? truncated.substring(0, lastNewline)
      : truncated;

    return finalMessage + '\n\n... (تم اختصار الرسالة)';
  }

  /**
   * Generate fallback message when main generation fails
   * @param property - Property details
   * @param booking - Booking request
   * @returns Simple fallback message
   */
  private generateFallbackMessage(property: Property, booking: BookingRequest): string {
    return `🏠 طلب حجز عقار جديد

📋 العقار: ${property.title}
👤 العميل: ${booking.customerInfo.name}
📞 الهاتف: ${booking.customerInfo.phoneNumber}
📅 نوع الطلب: ${booking.bookingType}

يرجى التواصل مع العميل.`;
  }

  /**
   * Map Firestore document to Booking interface
   * @param id - Document ID
   * @param data - Document data
   * @returns Booking object
   */
  private mapFirestoreToBooking(id: string, data: any): Booking {
    return {
      id,
      propertyId: data.propertyId,
      customerInfo: data.customerInfo,
      bookingType: data.bookingType,
      preferredDate: data.preferredDate?.toDate() || undefined,
      message: data.message || '',
      status: data.status || BookingStatus.PENDING,
      whatsappLinkGenerated: data.whatsappLinkGenerated || false,
      createdAt: data.createdAt?.toDate() || new Date()
    };
  }
}

// Export singleton instance
export const bookingService = BookingService.getInstance();
export default bookingService;