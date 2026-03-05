// Export database service
export { databaseService } from './database';

// Export image services
export { imageProcessingService } from './imageProcessing';
export { imageStorageService } from './imageStorage';

// Export AI services
export { deepseekClient } from './deepseekClient';
export { aiService } from './aiService';

// Export property service
export { propertyService } from './propertyService';

// Export booking service
export { bookingService } from './bookingService';

// Export analytics service
export { analyticsService } from './analyticsService';

// Export auth service
export { authService } from './authService';

// Export cache service
export { cacheService } from './cacheService';

// Service interfaces - will be implemented in subsequent tasks

import { 
  Property, 
  CreatePropertyRequest, 
  UpdatePropertyRequest, 
  PropertyFilters, 
  SearchCriteria,
  Booking,
  BookingRequest,
  BookingResult,
  UserCriteria,
  PropertySuggestion,
  UserProfile,
  PriceRange,
  PropertyStatistics,
  VisitorAnalytics,
  BookingTrends,
  TimePeriod,
  AnalyticsReport
} from '../types';

// Property Service Interface
export interface IPropertyService {
  getAllProperties(filters?: PropertyFilters): Promise<Property[]>;
  getPropertyById(id: string): Promise<Property | null>;
  createProperty(property: CreatePropertyRequest): Promise<Property>;
  updateProperty(id: string, updates: UpdatePropertyRequest): Promise<Property>;
  deleteProperty(id: string): Promise<boolean>;
  searchProperties(criteria: SearchCriteria): Promise<Property[]>;
  uploadPropertyImages(propertyId: string, images: File[]): Promise<string[]>;
}

// AI Service Interface
export interface IAIService {
  getSuggestions(criteria: UserCriteria): Promise<PropertySuggestion[]>;
  analyzeUserPreferences(userId: string): Promise<UserProfile>;
  generatePropertyDescription(property: Property): Promise<string>;
  predictPriceRange(location: string, type: string): Promise<PriceRange>;
}

// Booking Service Interface
export interface IBookingService {
  createBooking(booking: BookingRequest): Promise<BookingResult>;
  generateWhatsAppMessage(property: Property, booking: BookingRequest): string;
  generateWhatsAppLink(phoneNumber: string, message: string): string;
  trackBookingStatus(bookingId: string): Promise<Booking | null>;
}

// Analytics Service Interface
export interface IAnalyticsService {
  getPropertyStats(): Promise<PropertyStatistics>;
  getPopularAreas(): Promise<Array<{ name: string; visits: number; bookings: number; averagePrice: number }>>;
  getVisitorAnalytics(): Promise<VisitorAnalytics>;
  getBookingTrends(): Promise<BookingTrends>;
  generateReport(period: TimePeriod): Promise<AnalyticsReport>;
}