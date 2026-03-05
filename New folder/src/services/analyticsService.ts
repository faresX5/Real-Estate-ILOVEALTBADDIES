import {
  PropertyStatistics,
  AreaPopularity,
  VisitorAnalytics,
  BookingTrends,
  AnalyticsReport,
  TimePeriod,
  Property,
  Booking,
  PropertyVisit,
  BookingType,
  BookingStatus
} from '../types';
import { databaseService } from './database';
import { logger } from '../utils/logger';
import admin from 'firebase-admin';

/**
 * Analytics Service Implementation
 * Handles comprehensive analytics and reporting for the real estate platform
 * Implements property statistics, visitor analytics, and booking trends analysis
 */
export class AnalyticsService {
  private static instance: AnalyticsService;
  private readonly propertiesCollection = 'properties';
  private readonly bookingsCollection = 'bookings';
  private readonly visitsCollection = 'property_visits';

  private constructor() {}

  /**
   * Get singleton instance of AnalyticsService
   */
  public static getInstance(): AnalyticsService {
    if (!AnalyticsService.instance) {
      AnalyticsService.instance = new AnalyticsService();
    }
    return AnalyticsService.instance;
  }

  /**
   * Get comprehensive property statistics
   * @param period - Optional time period for filtering
   * @returns Promise<PropertyStatistics> - Property statistics
   */
  public async getPropertyStats(period?: TimePeriod): Promise<PropertyStatistics> {
    try {
      logger.info('📊 Generating property statistics', { period });

      const db = databaseService.getDatabase();
      
      // Get properties data
      let propertiesQuery: admin.firestore.Query = db.collection(this.propertiesCollection);
      if (period) {
        propertiesQuery = propertiesQuery
          .where('createdAt', '>=', period.start)
          .where('createdAt', '<=', period.end);
      }
      
      const propertiesSnapshot = await propertiesQuery.get();
      const properties: Property[] = [];
      propertiesSnapshot.forEach(doc => {
        const data = doc.data();
        properties.push(this.mapFirestoreToProperty(doc.id, data));
      });

      // Get visits data
      let visitsQuery: admin.firestore.Query = db.collection(this.visitsCollection);
      if (period) {
        visitsQuery = visitsQuery
          .where('visitedAt', '>=', period.start)
          .where('visitedAt', '<=', period.end);
      }
      
      const visitsSnapshot = await visitsQuery.get();
      const visits: PropertyVisit[] = [];
      visitsSnapshot.forEach(doc => {
        const data = doc.data();
        visits.push(this.mapFirestoreToVisit(doc.id, data));
      });

      // Get bookings data
      let bookingsQuery: admin.firestore.Query = db.collection(this.bookingsCollection);
      if (period) {
        bookingsQuery = bookingsQuery
          .where('createdAt', '>=', period.start)
          .where('createdAt', '<=', period.end);
      }
      
      const bookingsSnapshot = await bookingsQuery.get();
      const bookings: Booking[] = [];
      bookingsSnapshot.forEach(doc => {
        const data = doc.data();
        bookings.push(this.mapFirestoreToBooking(doc.id, data));
      });

      // Calculate statistics
      const totalProperties = properties.length;
      const totalVisits = visits.length;
      const totalBookings = bookings.length;

      // Calculate popular properties
      const popularProperties = this.calculatePopularProperties(properties, visits, bookings);

      // Calculate popular areas
      const popularAreas = this.calculatePopularAreas(properties, visits, bookings);

      // Calculate conversion rate
      const conversionRate = totalVisits > 0 ? totalBookings / totalVisits : 0;

      const statistics: PropertyStatistics = {
        totalProperties,
        totalVisits,
        totalBookings,
        popularProperties: popularProperties.slice(0, 10),
        popularAreas: popularAreas.slice(0, 5),
        conversionRate,
        period: period || {
          start: new Date(0),
          end: new Date()
        }
      };

      logger.info(`✅ Property statistics generated: ${totalProperties} properties, ${totalVisits} visits, ${totalBookings} bookings`);
      return statistics;

    } catch (error) {
      logger.error('❌ Error generating property statistics:', error);
      throw new Error(`Failed to generate property statistics: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get popular areas analysis
   * @returns Promise<AreaPopularity[]> - Popular areas data
   */
  public async getPopularAreas(): Promise<AreaPopularity[]> {
    try {
      logger.info('🏙️ Analyzing popular areas');

      const db = databaseService.getDatabase();
      
      // Get all properties
      const propertiesSnapshot = await db.collection(this.propertiesCollection).get();
      const properties: Property[] = [];
      propertiesSnapshot.forEach(doc => {
        const data = doc.data();
        properties.push(this.mapFirestoreToProperty(doc.id, data));
      });

      // Get all visits
      const visitsSnapshot = await db.collection(this.visitsCollection).get();
      const visits: PropertyVisit[] = [];
      visitsSnapshot.forEach(doc => {
        const data = doc.data();
        visits.push(this.mapFirestoreToVisit(doc.id, data));
      });

      // Get all bookings
      const bookingsSnapshot = await db.collection(this.bookingsCollection).get();
      const bookings: Booking[] = [];
      bookingsSnapshot.forEach(doc => {
        const data = doc.data();
        bookings.push(this.mapFirestoreToBooking(doc.id, data));
      });

      const popularAreas = this.calculatePopularAreas(properties, visits, bookings);

      logger.info(`✅ Popular areas analysis completed: ${popularAreas.length} areas`);
      return popularAreas;

    } catch (error) {
      logger.error('❌ Error analyzing popular areas:', error);
      throw new Error(`Failed to analyze popular areas: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get visitor analytics
   * @param period - Optional time period for filtering
   * @returns Promise<VisitorAnalytics> - Visitor analytics data
   */
  public async getVisitorAnalytics(period?: TimePeriod): Promise<VisitorAnalytics> {
    try {
      logger.info('👥 Generating visitor analytics', { period });

      const db = databaseService.getDatabase();
      
      // Get visits data
      let visitsQuery: admin.firestore.Query = db.collection(this.visitsCollection);
      if (period) {
        visitsQuery = visitsQuery
          .where('visitedAt', '>=', period.start)
          .where('visitedAt', '<=', period.end);
      }
      
      const visitsSnapshot = await visitsQuery.get();
      const visits: PropertyVisit[] = [];
      visitsSnapshot.forEach(doc => {
        const data = doc.data();
        visits.push(this.mapFirestoreToVisit(doc.id, data));
      });

      // Calculate analytics
      const totalVisitors = visits.length;
      const uniqueVisitors = new Set(visits.map(v => v.visitorId || v.ipAddress)).size;
      const pageViews = visits.length; // Each visit is a page view
      
      // Calculate average session duration
      const sessionsWithDuration = visits.filter(v => v.sessionDuration && v.sessionDuration > 0);
      const averageSessionDuration = sessionsWithDuration.length > 0
        ? sessionsWithDuration.reduce((sum, v) => sum + (v.sessionDuration || 0), 0) / sessionsWithDuration.length
        : 0;

      // Calculate bounce rate (visits with duration < 30 seconds or no duration)
      const bounces = visits.filter(v => !v.sessionDuration || v.sessionDuration < 30).length;
      const bounceRate = totalVisitors > 0 ? bounces / totalVisitors : 0;

      const analytics: VisitorAnalytics = {
        totalVisitors,
        uniqueVisitors,
        pageViews,
        averageSessionDuration,
        bounceRate
      };

      logger.info(`✅ Visitor analytics generated: ${totalVisitors} total, ${uniqueVisitors} unique visitors`);
      return analytics;

    } catch (error) {
      logger.error('❌ Error generating visitor analytics:', error);
      throw new Error(`Failed to generate visitor analytics: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get booking trends analysis
   * @param period - Optional time period for filtering
   * @returns Promise<BookingTrends> - Booking trends data
   */
  public async getBookingTrends(period?: TimePeriod): Promise<BookingTrends> {
    try {
      logger.info('📈 Analyzing booking trends', { period });

      const db = databaseService.getDatabase();
      
      // Get bookings data
      let bookingsQuery: admin.firestore.Query = db.collection(this.bookingsCollection);
      if (period) {
        bookingsQuery = bookingsQuery
          .where('createdAt', '>=', period.start)
          .where('createdAt', '<=', period.end);
      }
      
      const bookingsSnapshot = await bookingsQuery.get();
      const bookings: Booking[] = [];
      bookingsSnapshot.forEach(doc => {
        const data = doc.data();
        bookings.push(this.mapFirestoreToBooking(doc.id, data));
      });

      // Calculate trends
      const totalBookings = bookings.length;

      // Bookings by type
      const bookingsByType: Record<BookingType, number> = {
        [BookingType.VIEWING]: 0,
        [BookingType.INQUIRY]: 0,
        [BookingType.PURCHASE]: 0,
        [BookingType.RENT]: 0
      };

      bookings.forEach(booking => {
        bookingsByType[booking.bookingType]++;
      });

      // Bookings by status
      const bookingsByStatus: Record<BookingStatus, number> = {
        [BookingStatus.PENDING]: 0,
        [BookingStatus.CONFIRMED]: 0,
        [BookingStatus.COMPLETED]: 0,
        [BookingStatus.CANCELLED]: 0
      };

      bookings.forEach(booking => {
        bookingsByStatus[booking.status]++;
      });

      // Monthly trends (last 12 months or within period)
      const monthlyTrends = this.calculateMonthlyTrends(bookings, period);

      const trends: BookingTrends = {
        totalBookings,
        bookingsByType,
        bookingsByStatus,
        monthlyTrends
      };

      logger.info(`✅ Booking trends analysis completed: ${totalBookings} total bookings`);
      return trends;

    } catch (error) {
      logger.error('❌ Error analyzing booking trends:', error);
      throw new Error(`Failed to analyze booking trends: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Generate comprehensive analytics report
   * @param period - Time period for the report
   * @returns Promise<AnalyticsReport> - Complete analytics report
   */
  public async generateReport(period: TimePeriod): Promise<AnalyticsReport> {
    try {
      logger.info('📋 Generating comprehensive analytics report', { period });

      // Validate period
      if (!period.start || !period.end || period.start >= period.end) {
        throw new Error('Invalid time period provided');
      }

      // Generate all analytics components in parallel
      const [propertyStats, visitorAnalytics, bookingTrends] = await Promise.all([
        this.getPropertyStats(period),
        this.getVisitorAnalytics(period),
        this.getBookingTrends(period)
      ]);

      const report: AnalyticsReport = {
        propertyStats,
        visitorAnalytics,
        bookingTrends,
        generatedAt: new Date()
      };

      logger.info('✅ Comprehensive analytics report generated successfully');
      return report;

    } catch (error) {
      logger.error('❌ Error generating analytics report:', error);
      throw new Error(`Failed to generate analytics report: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  // ================================
  // Private Helper Methods
  // ================================

  /**
   * Calculate popular properties based on visits and bookings
   * @param properties - All properties
   * @param visits - All visits
   * @param bookings - All bookings
   * @returns Popular properties with popularity scores
   */
  private calculatePopularProperties(
    properties: Property[], 
    visits: PropertyVisit[], 
    bookings: Booking[]
  ): Array<{ property: Property; popularity: number }> {
    const popularityMap = new Map<string, number>();

    // Calculate popularity score for each property
    properties.forEach(property => {
      const propertyVisits = visits.filter(v => v.propertyId === property.id).length;
      const propertyBookings = bookings.filter(b => b.propertyId === property.id).length;
      
      // Popularity score: visits * 1 + bookings * 5 (bookings are more valuable)
      const popularity = propertyVisits + (propertyBookings * 5);
      popularityMap.set(property.id, popularity);
    });

    // Sort by popularity
    return properties
      .map(property => ({
        property,
        popularity: popularityMap.get(property.id) || 0
      }))
      .sort((a, b) => b.popularity - a.popularity);
  }

  /**
   * Calculate popular areas based on property data
   * @param properties - All properties
   * @param visits - All visits
   * @param bookings - All bookings
   * @returns Popular areas with statistics
   */
  private calculatePopularAreas(
    properties: Property[], 
    visits: PropertyVisit[], 
    bookings: Booking[]
  ): AreaPopularity[] {
    const areaMap = new Map<string, {
      visits: number;
      bookings: number;
      prices: number[];
    }>();

    // Initialize areas
    properties.forEach(property => {
      if (property.location?.area) {
        const area = property.location.area;
        if (!areaMap.has(area)) {
          areaMap.set(area, { visits: 0, bookings: 0, prices: [] });
        }
        
        // Add price if available
        if (property.price) {
          areaMap.get(area)!.prices.push(property.price);
        } else if (property.rentDetails?.monthlyRent) {
          // Convert monthly rent to approximate sale price (rent * 12 * 15)
          areaMap.get(area)!.prices.push(property.rentDetails.monthlyRent * 12 * 15);
        }
      }
    });

    // Count visits per area
    visits.forEach(visit => {
      const property = properties.find(p => p.id === visit.propertyId);
      if (property?.location?.area) {
        const areaData = areaMap.get(property.location.area);
        if (areaData) {
          areaData.visits++;
        }
      }
    });

    // Count bookings per area
    bookings.forEach(booking => {
      const property = properties.find(p => p.id === booking.propertyId);
      if (property?.location?.area) {
        const areaData = areaMap.get(property.location.area);
        if (areaData) {
          areaData.bookings++;
        }
      }
    });

    // Convert to AreaPopularity array
    const popularAreas: AreaPopularity[] = [];
    areaMap.forEach((data, areaName) => {
      const averagePrice = data.prices.length > 0
        ? data.prices.reduce((sum, price) => sum + price, 0) / data.prices.length
        : 0;

      popularAreas.push({
        name: areaName,
        visits: data.visits,
        bookings: data.bookings,
        averagePrice
      });
    });

    // Sort by total activity (visits + bookings * 3)
    return popularAreas.sort((a, b) => {
      const scoreA = a.visits + (a.bookings * 3);
      const scoreB = b.visits + (b.bookings * 3);
      return scoreB - scoreA;
    });
  }

  /**
   * Calculate monthly booking trends
   * @param bookings - All bookings
   * @param period - Optional period filter
   * @returns Monthly trends data
   */
  private calculateMonthlyTrends(
    bookings: Booking[], 
    period?: TimePeriod
  ): Array<{ month: string; bookings: number }> {
    const monthlyMap = new Map<string, number>();

    // Determine date range
    const now = new Date();
    const startDate = period?.start || new Date(now.getFullYear() - 1, now.getMonth(), 1);
    const endDate = period?.end || now;

    // Initialize months
    const currentDate = new Date(startDate);
    while (currentDate <= endDate) {
      const monthKey = `${currentDate.getFullYear()}-${String(currentDate.getMonth() + 1).padStart(2, '0')}`;
      monthlyMap.set(monthKey, 0);
      currentDate.setMonth(currentDate.getMonth() + 1);
    }

    // Count bookings per month
    bookings.forEach(booking => {
      const bookingDate = booking.createdAt;
      const monthKey = `${bookingDate.getFullYear()}-${String(bookingDate.getMonth() + 1).padStart(2, '0')}`;
      
      if (monthlyMap.has(monthKey)) {
        monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + 1);
      }
    });

    // Convert to array and sort
    const trends: Array<{ month: string; bookings: number }> = [];
    monthlyMap.forEach((count, monthKey) => {
      trends.push({
        month: monthKey,
        bookings: count
      });
    });

    return trends.sort((a, b) => a.month.localeCompare(b.month));
  }

  /**
   * Map Firestore document to Property interface
   * @param id - Document ID
   * @param data - Document data
   * @returns Property object
   */
  private mapFirestoreToProperty(id: string, data: any): Property {
    return {
      id,
      title: data.title || '',
      description: data.description || '',
      listingType: data.listingType,
      price: data.price,
      currency: data.currency,
      rentDetails: data.rentDetails,
      location: data.location,
      specifications: data.specifications,
      images: data.images || [],
      features: data.features || [],
      contactInfo: data.contactInfo,
      status: data.status,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date()
    };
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
      preferredDate: data.preferredDate?.toDate(),
      message: data.message || '',
      status: data.status,
      whatsappLinkGenerated: data.whatsappLinkGenerated || false,
      createdAt: data.createdAt?.toDate() || new Date()
    };
  }

  /**
   * Map Firestore document to PropertyVisit interface
   * @param id - Document ID
   * @param data - Document data
   * @returns PropertyVisit object
   */
  private mapFirestoreToVisit(id: string, data: any): PropertyVisit {
    return {
      id,
      propertyId: data.propertyId,
      visitorId: data.visitorId,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      referrer: data.referrer,
      visitedAt: data.visitedAt?.toDate() || new Date(),
      sessionDuration: data.sessionDuration
    };
  }
}

// Export singleton instance
export const analyticsService = AnalyticsService.getInstance();
export default analyticsService;