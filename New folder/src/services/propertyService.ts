import { 
  Property, 
  CreatePropertyRequest, 
  UpdatePropertyRequest, 
  PropertyFilters, 
  SearchCriteria,
  PropertyStatus,
  PropertyType,
  ListingType,
  PropertyImageData,
  UserCriteria,
  PropertySuggestion
} from '../types';
import { IPropertyService } from './index';
import { databaseService } from './database';
import { imageStorageService } from './imageStorage';
import { aiService } from './aiService';
import { cacheService } from './cacheService';
import { logger } from '../utils/logger';
import admin from 'firebase-admin';

/**
 * Property Service Implementation
 * Handles all property-related operations with Firebase Firestore
 * Implements basic CRUD operations and advanced search functionality
 */
export class PropertyService implements IPropertyService {
  private static instance: PropertyService;
  private readonly collectionName = 'properties';

  private constructor() {}

  /**
   * Get singleton instance of PropertyService
   */
  public static getInstance(): PropertyService {
    if (!PropertyService.instance) {
      PropertyService.instance = new PropertyService();
    }
    return PropertyService.instance;
  }

  /**
   * Get all properties with optional filters
   * @param filters - Optional filters to apply
   * @returns Promise<Property[]> - Array of properties
   */
  public async getAllProperties(filters?: PropertyFilters): Promise<Property[]> {
    try {
      logger.info('🔍 Fetching all properties', { filters });
      
      // Generate cache key
      const cacheKey = cacheService.generatePropertyKey(filters);
      
      // Try to get from cache first
      const cachedProperties = cacheService.get<Property[]>(cacheKey);
      if (cachedProperties) {
        logger.info(`✅ Retrieved ${cachedProperties.length} properties from cache`);
        return cachedProperties;
      }

      const db = databaseService.getDatabase();
      let query: admin.firestore.Query = db.collection(this.collectionName);

      // Apply filters if provided
      if (filters) {
        query = this.applyFilters(query, filters);
      }

      // Default to only active properties if no status filter specified
      if (!filters?.status) {
        query = query.where('status', '==', PropertyStatus.ACTIVE);
      }

      // Order by creation date (newest first)
      query = query.orderBy('createdAt', 'desc');

      const snapshot = await query.get();
      
      if (snapshot.empty) {
        logger.info('📭 No properties found');
        return [];
      }

      const properties: Property[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        properties.push(this.mapFirestoreToProperty(doc.id, data));
      });

      // Cache the results for 5 minutes
      cacheService.set(cacheKey, properties, 5 * 60 * 1000);

      logger.info(`✅ Retrieved ${properties.length} properties`);
      return properties;

    } catch (error) {
      logger.error('❌ Error fetching properties:', error);
      throw new Error(`Failed to fetch properties: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Get a single property by ID
   * @param id - Property ID
   * @returns Promise<Property | null> - Property or null if not found
   */
  public async getPropertyById(id: string): Promise<Property | null> {
    try {
      logger.info(`🔍 Fetching property by ID: ${id}`);
      
      if (!id || typeof id !== 'string') {
        throw new Error('Property ID is required and must be a string');
      }

      const db = databaseService.getDatabase();
      const doc = await db.collection(this.collectionName).doc(id).get();

      if (!doc.exists) {
        logger.info(`📭 Property not found: ${id}`);
        return null;
      }

      const data = doc.data();
      if (!data) {
        logger.warn(`⚠️ Property document exists but has no data: ${id}`);
        return null;
      }

      const property = this.mapFirestoreToProperty(doc.id, data);
      logger.info(`✅ Retrieved property: ${property.title}`);
      
      return property;

    } catch (error) {
      logger.error(`❌ Error fetching property ${id}:`, error);
      throw new Error(`Failed to fetch property: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Create a new property
   * @param propertyData - Property creation data
   * @returns Promise<Property> - Created property
   */
  public async createProperty(propertyData: CreatePropertyRequest): Promise<Property> {
    try {
      logger.info('🏗️ Creating new property', { title: propertyData.title });
      
      // Validate required fields
      this.validateCreatePropertyRequest(propertyData);

      const db = databaseService.getDatabase();
      const now = new Date();
      
      // Prepare property document
      const propertyDoc = {
        ...propertyData,
        status: PropertyStatus.ACTIVE,
        createdAt: now,
        updatedAt: now,
        images: [], // Images will be added via uploadPropertyImages method
        features: propertyData.features || []
      };

      // Create the document
      const docRef = await db.collection(this.collectionName).add(propertyDoc);
      
      // Retrieve the created document
      const createdDoc = await docRef.get();
      const createdProperty = this.mapFirestoreToProperty(docRef.id, createdDoc.data()!);

      // Invalidate property caches
      cacheService.invalidatePattern('properties:');

      logger.info(`✅ Property created successfully: ${createdProperty.id}`);
      return createdProperty;

    } catch (error) {
      logger.error('❌ Error creating property:', error);
      throw new Error(`Failed to create property: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Update an existing property
   * @param id - Property ID
   * @param updates - Updates to apply
   * @returns Promise<Property> - Updated property
   */
  public async updateProperty(id: string, updates: UpdatePropertyRequest): Promise<Property> {
    try {
      logger.info(`🔄 Updating property: ${id}`, { updates });
      
      if (!id || typeof id !== 'string') {
        throw new Error('Property ID is required and must be a string');
      }

      const db = databaseService.getDatabase();
      const docRef = db.collection(this.collectionName).doc(id);
      
      // Check if property exists
      const doc = await docRef.get();
      if (!doc.exists) {
        throw new Error(`Property not found: ${id}`);
      }

      // Prepare update data
      const updateData = {
        ...updates,
        updatedAt: new Date()
      };

      // Remove undefined values
      Object.keys(updateData).forEach(key => {
        if (updateData[key as keyof typeof updateData] === undefined) {
          delete updateData[key as keyof typeof updateData];
        }
      });

      // Update the document
      await docRef.update(updateData);
      
      // Retrieve the updated document
      const updatedDoc = await docRef.get();
      const updatedProperty = this.mapFirestoreToProperty(id, updatedDoc.data()!);

      logger.info(`✅ Property updated successfully: ${id}`);
      return updatedProperty;

    } catch (error) {
      logger.error(`❌ Error updating property ${id}:`, error);
      throw new Error(`Failed to update property: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Delete a property (soft delete by setting status to inactive)
   * @param id - Property ID
   * @returns Promise<boolean> - Success status
   */
  public async deleteProperty(id: string): Promise<boolean> {
    try {
      logger.info(`🗑️ Deleting property: ${id}`);
      
      if (!id || typeof id !== 'string') {
        throw new Error('Property ID is required and must be a string');
      }

      const db = databaseService.getDatabase();
      const docRef = db.collection(this.collectionName).doc(id);
      
      // Check if property exists
      const doc = await docRef.get();
      if (!doc.exists) {
        throw new Error(`Property not found: ${id}`);
      }

      // Soft delete by updating status
      await docRef.update({
        status: PropertyStatus.INACTIVE,
        updatedAt: new Date()
      });

      logger.info(`✅ Property deleted successfully: ${id}`);
      return true;

    } catch (error) {
      logger.error(`❌ Error deleting property ${id}:`, error);
      throw new Error(`Failed to delete property: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Search properties with advanced criteria
   * @param criteria - Search criteria
   * @returns Promise<Property[]> - Matching properties
   */
  public async searchProperties(criteria: SearchCriteria): Promise<Property[]> {
    try {
      logger.info('🔍 Searching properties with criteria', { criteria });
      
      const db = databaseService.getDatabase();
      let query: admin.firestore.Query = db.collection(this.collectionName);

      // Apply filters
      query = this.applyFilters(query, criteria);

      // Apply sorting
      if (criteria.sortBy) {
        const direction = criteria.sortOrder === 'asc' ? 'asc' : 'desc';
        query = query.orderBy(criteria.sortBy, direction);
      } else {
        // Default sorting by creation date
        query = query.orderBy('createdAt', 'desc');
      }

      // Apply limit
      if (criteria.maxResults && criteria.maxResults > 0) {
        query = query.limit(criteria.maxResults);
      }

      const snapshot = await query.get();
      
      if (snapshot.empty) {
        logger.info('📭 No properties found matching criteria');
        return [];
      }

      const properties: Property[] = [];
      snapshot.forEach(doc => {
        const data = doc.data();
        properties.push(this.mapFirestoreToProperty(doc.id, data));
      });

      logger.info(`✅ Found ${properties.length} properties matching criteria`);
      return properties;

    } catch (error) {
      logger.error('❌ Error searching properties:', error);
      throw new Error(`Failed to search properties: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Upload property images (placeholder - will be implemented in task 5.2)
   * @param propertyId - Property ID
   * @param images - Images to upload
   * @returns Promise<string[]> - Array of image URLs
   */
  public async uploadPropertyImages(propertyId: string, images: File[]): Promise<string[]> {
    try {
      logger.info(`📸 Uploading ${images.length} images for property: ${propertyId}`);
      
      if (!propertyId || typeof propertyId !== 'string') {
        throw new Error('Property ID is required and must be a string');
      }

      if (!images || images.length === 0) {
        throw new Error('At least one image is required');
      }

      // Check if property exists
      const property = await this.getPropertyById(propertyId);
      if (!property) {
        throw new Error(`Property not found: ${propertyId}`);
      }

      // Convert File objects to Buffer arrays
      const imageBuffers: Buffer[] = [];
      for (const file of images) {
        const arrayBuffer = await file.arrayBuffer();
        const buffer = Buffer.from(arrayBuffer);
        imageBuffers.push(buffer);
      }

      // Upload images using image storage service
      const uploadResult = await imageStorageService.uploadPropertyImages(imageBuffers, propertyId);
      
      if (!uploadResult.success || !uploadResult.uploadedImages) {
        throw new Error(uploadResult.error || 'Failed to upload images');
      }

      // Prepare image data for database
      const imageData: PropertyImageData[] = uploadResult.uploadedImages.map(img => ({
        url: img.url,
        publicId: img.publicId,
        thumbnailUrl: img.thumbnailUrl,
        mediumUrl: img.mediumUrl,
        largeUrl: img.largeUrl,
        uploadedAt: new Date()
      }));

      // Update property with new images
      const db = databaseService.getDatabase();
      const docRef = db.collection(this.collectionName).doc(propertyId);
      
      await docRef.update({
        images: imageData,
        updatedAt: new Date()
      });

      // Return array of image URLs
      const imageUrls = imageData.map(img => img.url);
      
      logger.info(`✅ Successfully uploaded ${imageUrls.length} images for property: ${propertyId}`);
      return imageUrls;

    } catch (error) {
      logger.error(`❌ Error uploading images for property ${propertyId}:`, error);
      throw new Error(`Failed to upload property images: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Smart property search combining traditional search with AI recommendations
   * Implements the algorithm from the design document
   * @param criteria - Search criteria
   * @param userCriteria - Optional user criteria for AI enhancement
   * @returns Promise<PropertySuggestion[]> - Enhanced search results with AI suggestions
   */
  public async smartPropertySearch(
    criteria: SearchCriteria, 
    userCriteria?: UserCriteria
  ): Promise<PropertySuggestion[]> {
    try {
      logger.info('🧠 Starting smart property search', { criteria, userCriteria });

      // Step 1: Basic database search
      logger.info('📊 Step 1: Performing basic database search');
      const baseResults = await this.searchProperties(criteria);
      
      if (baseResults.length === 0) {
        logger.info('📭 No properties found in basic search');
        return [];
      }

      logger.info(`✅ Found ${baseResults.length} properties in basic search`);

      // Step 2: Apply advanced filters (client-side filtering for complex criteria)
      logger.info('🔍 Step 2: Applying advanced filters');
      const filteredResults = this.applyAdvancedFilters(baseResults, criteria);
      
      logger.info(`✅ ${filteredResults.length} properties after advanced filtering`);

      // Step 3: Get AI suggestions if user criteria provided
      let aiSuggestions: PropertySuggestion[] = [];
      if (userCriteria) {
        try {
          logger.info('🤖 Step 3: Getting AI suggestions');
          aiSuggestions = await aiService.getSuggestions(userCriteria);
          logger.info(`✅ Generated ${aiSuggestions.length} AI suggestions`);
        } catch (error) {
          logger.warn('⚠️ AI suggestions failed, continuing with traditional search:', error);
        }
      }

      // Step 4: Merge and rank results
      logger.info('🔄 Step 4: Merging and ranking results');
      const finalResults = this.mergeAndRankResults(filteredResults, aiSuggestions, criteria);

      // Step 5: Apply result limit
      logger.info('📏 Step 5: Applying result limit');
      const maxResults = criteria.maxResults || 20;
      const limitedResults = finalResults.slice(0, maxResults);

      logger.info(`✅ Smart search completed: ${limitedResults.length} final results`);
      return limitedResults;

    } catch (error) {
      logger.error('❌ Smart property search failed:', error);
      
      // Fallback to traditional search
      logger.info('🔄 Falling back to traditional search');
      const fallbackResults = await this.searchProperties(criteria);
      return fallbackResults.map(property => ({
        property,
        matchScore: 75,
        reasons: ['نتيجة بحث تقليدية', 'يطابق المعايير الأساسية']
      }));
    }
  }

  // ================================
  // Private Helper Methods
  // ================================

  /**
   * Apply advanced filters that require client-side processing
   * @param properties - Properties to filter
   * @param criteria - Search criteria
   * @returns Filtered properties
   */
  private applyAdvancedFilters(properties: Property[], criteria: SearchCriteria): Property[] {
    return properties.filter(property => {
      // Price range filter (for sale properties)
      if (criteria.priceRange && property.price) {
        if (criteria.priceRange.min && property.price < criteria.priceRange.min) {
          return false;
        }
        if (criteria.priceRange.max && property.price > criteria.priceRange.max) {
          return false;
        }
      }

      // Rent range filter (for rental properties)
      if (criteria.rentRange && property.rentDetails?.monthlyRent) {
        if (criteria.rentRange.min && property.rentDetails.monthlyRent < criteria.rentRange.min) {
          return false;
        }
        if (criteria.rentRange.max && property.rentDetails.monthlyRent > criteria.rentRange.max) {
          return false;
        }
      }

      // Bedrooms range filter
      if (criteria.bedrooms && property.specifications?.bedrooms) {
        if (criteria.bedrooms.min && property.specifications.bedrooms < criteria.bedrooms.min) {
          return false;
        }
        if (criteria.bedrooms.max && property.specifications.bedrooms > criteria.bedrooms.max) {
          return false;
        }
      }

      // Bathrooms range filter
      if (criteria.bathrooms && property.specifications?.bathrooms) {
        if (criteria.bathrooms.min && property.specifications.bathrooms < criteria.bathrooms.min) {
          return false;
        }
        if (criteria.bathrooms.max && property.specifications.bathrooms > criteria.bathrooms.max) {
          return false;
        }
      }

      // Area range filter
      if (criteria.area && property.specifications?.area) {
        if (criteria.area.min && property.specifications.area < criteria.area.min) {
          return false;
        }
        if (criteria.area.max && property.specifications.area > criteria.area.max) {
          return false;
        }
      }

      // Minimum rental period filter
      if (criteria.minRentalPeriod && property.rentDetails?.minRentalPeriod) {
        if (property.rentDetails.minRentalPeriod > criteria.minRentalPeriod) {
          return false;
        }
      }

      return true;
    });
  }

  /**
   * Merge traditional search results with AI suggestions and rank them
   * @param traditionalResults - Results from traditional search
   * @param aiSuggestions - AI-generated suggestions
   * @param criteria - Original search criteria
   * @returns Merged and ranked results
   */
  private mergeAndRankResults(
    traditionalResults: Property[], 
    aiSuggestions: PropertySuggestion[], 
    criteria: SearchCriteria
  ): PropertySuggestion[] {
    const resultMap = new Map<string, PropertySuggestion>();

    // Add traditional results with base scoring
    traditionalResults.forEach((property, index) => {
      const baseScore = Math.max(50, 90 - (index * 2)); // Decreasing score based on position
      const reasons = ['يطابق معايير البحث الأساسية'];

      // Add specific reasons based on criteria matches
      if (criteria.priceRange && property.price) {
        if (property.price >= (criteria.priceRange.min || 0) && 
            property.price <= (criteria.priceRange.max || Infinity)) {
          reasons.push('السعر ضمن النطاق المطلوب');
        }
      }

      if (criteria.location?.area && property.location?.area === criteria.location.area) {
        reasons.push('في المنطقة المطلوبة');
      }

      if (criteria.propertyType && property.specifications?.propertyType === criteria.propertyType) {
        reasons.push('نوع العقار مطابق');
      }

      resultMap.set(property.id, {
        property,
        matchScore: baseScore,
        reasons
      });
    });

    // Merge AI suggestions (they may override traditional results with better scores)
    aiSuggestions.forEach(suggestion => {
      const existingResult = resultMap.get(suggestion.property.id);
      
      if (existingResult) {
        // Combine scores and reasons
        const combinedScore = Math.round((existingResult.matchScore + suggestion.matchScore) / 2);
        const combinedReasons = [
          ...existingResult.reasons,
          ...suggestion.reasons.filter(reason => !existingResult.reasons.includes(reason))
        ];

        resultMap.set(suggestion.property.id, {
          property: suggestion.property,
          matchScore: Math.min(100, combinedScore + 5), // Bonus for AI+traditional match
          reasons: combinedReasons
        });
      } else {
        // Add new AI suggestion
        resultMap.set(suggestion.property.id, suggestion);
      }
    });

    // Convert to array and sort by match score
    const finalResults = Array.from(resultMap.values())
      .sort((a, b) => b.matchScore - a.matchScore);

    return finalResults;
  }

  /**
   * Apply filters to Firestore query
   * @param query - Base query
   * @param filters - Filters to apply
   * @returns Modified query
   */
  private applyFilters(query: admin.firestore.Query, filters: PropertyFilters): admin.firestore.Query {
    let modifiedQuery = query;

    // Listing type filter
    if (filters.listingType) {
      modifiedQuery = modifiedQuery.where('listingType', '==', filters.listingType);
    }

    // Property type filter
    if (filters.propertyType) {
      modifiedQuery = modifiedQuery.where('specifications.propertyType', '==', filters.propertyType);
    }

    // Status filter
    if (filters.status) {
      modifiedQuery = modifiedQuery.where('status', '==', filters.status);
    }

    // Location filters
    if (filters.location?.city) {
      modifiedQuery = modifiedQuery.where('location.city', '==', filters.location.city);
    }
    if (filters.location?.area) {
      modifiedQuery = modifiedQuery.where('location.area', '==', filters.location.area);
    }

    // Furnished filter
    if (filters.furnished !== undefined) {
      modifiedQuery = modifiedQuery.where('specifications.furnished', '==', filters.furnished);
    }

    // Note: Range filters (price, bedrooms, etc.) require client-side filtering
    // due to Firestore limitations with range queries on multiple fields
    
    return modifiedQuery;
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
      listingType: data.listingType || ListingType.SALE,
      price: data.price,
      currency: data.currency,
      rentDetails: data.rentDetails,
      location: data.location,
      specifications: data.specifications,
      images: data.images || [],
      features: data.features || [],
      contactInfo: data.contactInfo,
      status: data.status || PropertyStatus.ACTIVE,
      createdAt: data.createdAt?.toDate() || new Date(),
      updatedAt: data.updatedAt?.toDate() || new Date()
    };
  }

  /**
   * Validate create property request
   * @param data - Property creation data
   */
  private validateCreatePropertyRequest(data: CreatePropertyRequest): void {
    if (!data.title || data.title.trim().length === 0) {
      throw new Error('Property title is required');
    }

    if (!data.description || data.description.trim().length === 0) {
      throw new Error('Property description is required');
    }

    if (!data.listingType || !Object.values(ListingType).includes(data.listingType)) {
      throw new Error('Valid listing type is required');
    }

    // Validate price for sale properties
    if (data.listingType === ListingType.SALE && (!data.price || data.price <= 0)) {
      throw new Error('Price is required for sale properties and must be greater than 0');
    }

    // Validate rent details for rental properties
    if (data.listingType === ListingType.RENT && (!data.rentDetails || !data.rentDetails.monthlyRent || data.rentDetails.monthlyRent <= 0)) {
      throw new Error('Monthly rent is required for rental properties and must be greater than 0');
    }

    // Validate property type if specifications provided
    if (data.specifications?.propertyType && !Object.values(PropertyType).includes(data.specifications.propertyType)) {
      throw new Error('Invalid property type');
    }

    // Validate contact info if provided
    if (data.contactInfo) {
      if (!data.contactInfo.agentName || data.contactInfo.agentName.trim().length === 0) {
        throw new Error('Agent name is required when contact info is provided');
      }
      if (!data.contactInfo.phoneNumber || data.contactInfo.phoneNumber.trim().length === 0) {
        throw new Error('Phone number is required when contact info is provided');
      }
      if (!data.contactInfo.email || data.contactInfo.email.trim().length === 0) {
        throw new Error('Email is required when contact info is provided');
      }
    }
  }
}

// Export singleton instance
export const propertyService = PropertyService.getInstance();
export default propertyService;