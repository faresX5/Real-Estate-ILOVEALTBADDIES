import { deepseekClient } from './deepseekClient';
import { databaseService } from './database';
import { logger } from '../utils/logger';
import { optimizedAIService } from './ai';
import {
  UserCriteria,
  PropertySuggestion,
  UserProfile,
  PriceRange,
  Property,
  PropertyType,
  SearchCriteria
} from '../types';

/**
 * AI Service for intelligent property recommendations and analysis
 * Uses DeepSeek API for natural language processing and machine learning
 */
export class AIService {
  private initialized = false;

  /**
   * Initialize the AI service
   */
  async initialize(): Promise<void> {
    try {
      logger.info('🤖 Initializing AI Service...');
      
      // Validate DeepSeek configuration
      (deepseekClient.constructor as any).validateConfig();
      
      // Test connection to DeepSeek API
      const isConnected = await deepseekClient.testConnection();
      if (!isConnected) {
        throw new Error('Failed to connect to DeepSeek API');
      }
      
      this.initialized = true;
      logger.info('✅ AI Service initialized successfully');
    } catch (error) {
      logger.error('❌ Failed to initialize AI Service:', error);
      throw new Error(`AI Service initialization failed: ${error}`);
    }
  }

  /**
   * Get intelligent property suggestions based on user criteria
   * Now uses the optimized AI service for better performance and cost savings
   */
  async getSuggestions(criteria: UserCriteria): Promise<PropertySuggestion[]> {
    this.ensureInitialized();
    
    try {
      logger.info('🔍 Generating AI property suggestions for criteria:', criteria);
      
      // Convert UserCriteria to a natural language message
      const message = this.convertCriteriaToMessage(criteria);
      
      // Use the optimized AI service
      const response = await optimizedAIService.getSmartSuggestions(
        'anonymous', // UserCriteria doesn't have userId
        message
      );
      
      if (!response.success) {
        logger.warn('⚠️ Optimized AI service returned error:', response.error);
        // Fallback to rule-based suggestions
        return this.getFallbackSuggestions(criteria);
      }
      
      // Convert response suggestions to match PropertySuggestion type
      const suggestions: PropertySuggestion[] = (response.suggestions || []).map(s => ({
        property: s.property as any, // Type conversion from AI Property to main Property
        matchScore: s.matchScore,
        reasons: [s.reason] // Convert single reason to array
      }));
      
      logger.info(`✅ Generated ${suggestions.length} AI property suggestions`);
      return suggestions;
      
    } catch (error) {
      logger.error('❌ Failed to generate AI suggestions:', error);
      
      // Fallback to rule-based suggestions
      logger.info('🔄 Falling back to rule-based suggestions...');
      return this.getFallbackSuggestions(criteria);
    }
  }

  /**
   * Convert UserCriteria to natural language message for the optimized AI service
   */
  private convertCriteriaToMessage(criteria: UserCriteria): string {
    const parts: string[] = [];
    
    // Add budget
    if (criteria.budget) {
      parts.push(`بميزانية ${criteria.budget} ليرة`);
    }
    
    // Add location
    if (criteria.preferredAreas && criteria.preferredAreas.length > 0) {
      parts.push(`في ${criteria.preferredAreas.join(' أو ')}`);
    }
    
    // Add family size (convert to bedrooms estimate)
    if (criteria.familySize) {
      const bedrooms = Math.ceil(criteria.familySize / 2);
      parts.push(`${bedrooms} غرف`);
    }
    
    // Add preferences
    if (criteria.preferences && criteria.preferences.length > 0) {
      parts.push(`مع ${criteria.preferences.join('، ')}`);
    }
    
    // Default message if no criteria
    if (parts.length === 0) {
      return 'بدي عقار مناسب';
    }
    
    return 'بدي عقار ' + parts.join(' ');
  }

  /**
   * Analyze user preferences and create a detailed profile
   */
  async analyzeUserPreferences(userId: string): Promise<UserProfile> {
    this.ensureInitialized();
    
    try {
      logger.info(`🧠 Analyzing user preferences for user: ${userId}`);
      
      // Get user data from database
      const userData = await this.getUserData(userId);
      
      if (!userData.searchHistory.length && !userData.viewedProperties.length) {
        // Return basic profile for new users
        return this.createBasicUserProfile(userId);
      }
      
      // Analyze with AI
      const aiAnalysis = await deepseekClient.analyzeUserPreferences(
        userData.searchHistory,
        userData.viewedProperties,
        userData.interactions
      );
      
      // Create structured user profile
      const profile = await this.createUserProfileFromAnalysis(userId, aiAnalysis, userData);
      
      logger.info(`✅ Created user profile for user: ${userId}`);
      return profile;
      
    } catch (error) {
      logger.error('❌ Failed to analyze user preferences:', error);
      
      // Return basic profile as fallback
      return this.createBasicUserProfile(userId);
    }
  }

  /**
   * Generate attractive property description using AI
   */
  async generatePropertyDescription(property: Property): Promise<string> {
    this.ensureInitialized();
    
    try {
      logger.info(`📝 Generating AI description for property: ${property.id}`);
      
      const description = await deepseekClient.generatePropertyDescription(property);
      
      // Clean and validate the generated description
      const cleanDescription = this.cleanGeneratedText(description);
      
      if (cleanDescription.length < 50) {
        throw new Error('Generated description too short');
      }
      
      logger.info(`✅ Generated property description (${cleanDescription.length} chars)`);
      return cleanDescription;
      
    } catch (error) {
      logger.error('❌ Failed to generate property description:', error);
      
      // Return fallback description
      return this.generateFallbackDescription(property);
    }
  }

  /**
   * Predict price range for a property based on market data
   */
  async predictPriceRange(location: string, type: PropertyType): Promise<PriceRange> {
    this.ensureInitialized();
    
    try {
      logger.info(`💰 Predicting price range for ${type} in ${location}`);
      
      // Get market data for similar properties
      const marketData = await this.getMarketData(location, type);
      
      if (marketData.length === 0) {
        throw new Error('Insufficient market data');
      }
      
      // Get AI prediction
      const aiPrediction = await deepseekClient.predictPriceRange(
        location,
        type,
        { propertyType: type },
        marketData
      );
      
      // Parse AI response and create structured price range
      const priceRange = this.parseAIPriceRange(aiPrediction, marketData);
      
      logger.info(`✅ Predicted price range: ${priceRange.min} - ${priceRange.max}`);
      return priceRange;
      
    } catch (error) {
      logger.error('❌ Failed to predict price range:', error);
      
      // Try to get market data for statistical fallback
      try {
        const marketData = await this.getMarketData(location, type);
        return this.calculateStatisticalPriceRange(location, type, marketData);
      } catch (marketError) {
        // Return default ranges if market data also fails
        return this.calculateStatisticalPriceRange(location, type);
      }
    }
  }

  /**
   * Get relevant properties based on user criteria
   */
  private async getRelevantProperties(criteria: UserCriteria): Promise<Property[]> {
    const searchCriteria: SearchCriteria = {
      maxResults: 50,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    };

    // Add budget filter if provided
    if (criteria.budget) {
      searchCriteria.priceRange = {
        max: criteria.budget * 1.2 // Allow 20% over budget
      };
    }

    // Add location filter if provided
    if (criteria.preferredAreas && criteria.preferredAreas.length > 0) {
      // For now, we'll get all properties and filter later
      // In a real implementation, you'd want to optimize this query
    }

    return await (databaseService as any).searchProperties(searchCriteria);
  }

  /**
   * Parse AI suggestions response into structured format
   */
  private async parseAISuggestions(
    aiResponse: string,
    availableProperties: Property[]
  ): Promise<PropertySuggestion[]> {
    const suggestions: PropertySuggestion[] = [];
    
    try {
      // Try to extract structured data from AI response
      // This is a simplified parser - in production, you'd want more robust parsing
      const lines = aiResponse.split('\n');
      let currentProperty: Property | null = null;
      let currentScore = 0;
      let currentReasons: string[] = [];
      
      for (const line of lines) {
        const trimmedLine = line.trim();
        
        // Look for property references (by ID or title)
        const propertyMatch = availableProperties.find(p => 
          trimmedLine.includes(p.id) || 
          trimmedLine.includes(p.title) ||
          (p.title && trimmedLine.includes(p.title.substring(0, 20)))
        );
        
        if (propertyMatch) {
          // Save previous property if exists
          if (currentProperty) {
            suggestions.push({
              property: currentProperty,
              matchScore: currentScore,
              reasons: currentReasons
            });
          }
          
          currentProperty = propertyMatch;
          currentScore = this.extractScoreFromLine(trimmedLine);
          currentReasons = [];
        } else if (currentProperty && trimmedLine.length > 10) {
          // Add as reason if it's a meaningful line
          if (trimmedLine.includes('سبب') || trimmedLine.includes('مميز') || trimmedLine.includes('مناسب')) {
            currentReasons.push(trimmedLine);
          }
        }
      }
      
      // Add last property
      if (currentProperty) {
        suggestions.push({
          property: currentProperty,
          matchScore: currentScore,
          reasons: currentReasons
        });
      }
      
    } catch (error) {
      logger.warn('⚠️ Failed to parse AI suggestions, using fallback');
    }
    
    // If parsing failed or no suggestions found, create basic suggestions
    if (suggestions.length === 0) {
      return availableProperties.slice(0, 5).map(property => ({
        property,
        matchScore: Math.floor(Math.random() * 30) + 70, // 70-100%
        reasons: ['عقار مناسب للمعايير المحددة', 'موقع جيد', 'سعر مناسب']
      }));
    }
    
    // Sort by match score and return top 10
    return suggestions
      .sort((a, b) => b.matchScore - a.matchScore)
      .slice(0, 10);
  }

  /**
   * Extract score from AI response line
   */
  private extractScoreFromLine(line: string): number {
    const scoreMatch = line.match(/(\d+)%/);
    if (scoreMatch && scoreMatch[1]) {
      return parseInt(scoreMatch[1]);
    }
    
    // Look for Arabic numbers
    const arabicScoreMatch = line.match(/([٠-٩]+)%/);
    if (arabicScoreMatch && arabicScoreMatch[1]) {
      return this.convertArabicToEnglishNumber(arabicScoreMatch[1]);
    }
    
    // Default score
    return 85;
  }

  /**
   * Convert Arabic numerals to English
   */
  private convertArabicToEnglishNumber(arabicNum: string): number {
    const arabicToEnglish: { [key: string]: string } = {
      '٠': '0', '١': '1', '٢': '2', '٣': '3', '٤': '4',
      '٥': '5', '٦': '6', '٧': '7', '٨': '8', '٩': '9'
    };
    
    let englishNum = '';
    for (const char of arabicNum) {
      englishNum += arabicToEnglish[char] || char;
    }
    
    return parseInt(englishNum) || 85;
  }

  /**
   * Get user data for analysis
   */
  private async getUserData(userId: string): Promise<{
    searchHistory: SearchCriteria[];
    viewedProperties: Property[];
    interactions: any[];
  }> {
    // In a real implementation, you'd fetch this from the database
    // For now, return empty data
    return {
      searchHistory: [],
      viewedProperties: [],
      interactions: []
    };
  }

  /**
   * Create basic user profile for new users
   */
  private createBasicUserProfile(userId: string): UserProfile {
    return {
      userId,
      preferences: {},
      searchHistory: [],
      viewedProperties: [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  /**
   * Create user profile from AI analysis
   */
  private async createUserProfileFromAnalysis(
    userId: string,
    aiAnalysis: string,
    userData: any
  ): Promise<UserProfile> {
    // Parse AI analysis and create structured profile
    // This is simplified - in production, you'd want more sophisticated parsing
    
    const preferences: UserCriteria = {};
    
    // Extract budget if mentioned
    const budgetMatch = aiAnalysis.match(/(\d+)\s*(ريال|رس|SR)/);
    if (budgetMatch && budgetMatch[1]) {
      preferences.budget = parseInt(budgetMatch[1]);
    }
    
    // Extract preferred areas
    const areaMatches = aiAnalysis.match(/(الرياض|جدة|الدمام|مكة|المدينة|الطائف)/g);
    if (areaMatches) {
      preferences.preferredAreas = [...new Set(areaMatches)];
    }
    
    return {
      userId,
      preferences,
      searchHistory: userData.searchHistory || [],
      viewedProperties: userData.viewedProperties || [],
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  /**
   * Clean generated text from AI
   */
  private cleanGeneratedText(text: string): string {
    return text
      .trim()
      .replace(/^\*+\s*/, '') // Remove leading asterisks
      .replace(/\*+\s*$/, '') // Remove trailing asterisks
      .replace(/\n\s*\n/g, '\n') // Remove extra line breaks
      .substring(0, 1000); // Limit length
  }

  /**
   * Generate fallback description without AI
   */
  private generateFallbackDescription(property: Property): string {
    const parts = [];
    
    parts.push(`${property.title}`);
    
    if (property.specifications) {
      const specs = property.specifications;
      parts.push(`يتكون من ${specs.bedrooms} غرف نوم و ${specs.bathrooms} حمامات`);
      parts.push(`بمساحة ${specs.area} متر مربع`);
    }
    
    if (property.location) {
      parts.push(`يقع في منطقة ${property.location.area}, ${property.location.city}`);
    }
    
    if (property.features && property.features.length > 0) {
      parts.push(`يتميز بـ ${property.features.slice(0, 3).join(', ')}`);
    }
    
    parts.push('عقار مميز في موقع استراتيجي مناسب للعائلات.');
    
    return parts.join('. ') + '.';
  }

  /**
   * Get market data for price prediction
   */
  private async getMarketData(location: string, type: PropertyType): Promise<Property[]> {
    const searchCriteria: SearchCriteria = {
      location: { area: location },
      propertyType: type,
      maxResults: 20,
      sortBy: 'createdAt',
      sortOrder: 'desc'
    };
    
    return await (databaseService as any).searchProperties(searchCriteria);
  }

  /**
   * Parse AI price range response
   */
  private parseAIPriceRange(aiResponse: string, marketData: Property[]): PriceRange {
    // Extract price range from AI response
    const priceMatches = aiResponse.match(/(\d+(?:,\d+)*)\s*-\s*(\d+(?:,\d+)*)/);
    
    if (priceMatches && priceMatches[1] && priceMatches[2]) {
      const min = parseInt(priceMatches[1].replace(/,/g, ''));
      const max = parseInt(priceMatches[2].replace(/,/g, ''));
      const average = (min + max) / 2;
      
      return {
        min,
        max,
        average,
        confidence: 0.8 // AI-based prediction confidence
      };
    }
    
    // Fallback to statistical calculation
    return this.calculateStatisticalPriceRange('', PropertyType.APARTMENT, marketData);
  }

  /**
   * Calculate statistical price range from market data
   */
  private calculateStatisticalPriceRange(
    location: string,
    type: PropertyType,
    marketData?: Property[]
  ): PriceRange {
    if (!marketData) {
      // Return default ranges based on property type
      const defaultRanges = {
        [PropertyType.APARTMENT]: { min: 300000, max: 800000, average: 550000 },
        [PropertyType.VILLA]: { min: 800000, max: 2000000, average: 1400000 },
        [PropertyType.OFFICE]: { min: 200000, max: 1000000, average: 600000 },
        [PropertyType.SHOP]: { min: 150000, max: 500000, average: 325000 },
        [PropertyType.WAREHOUSE]: { min: 500000, max: 1500000, average: 1000000 },
        [PropertyType.LAND]: { min: 100000, max: 2000000, average: 1050000 }
      };
      
      return {
        ...defaultRanges[type],
        confidence: 0.5 // Lower confidence for default ranges
      };
    }
    
    const prices = marketData
      .filter(p => p.price && p.price > 0)
      .map(p => p.price!);
    
    if (prices.length === 0) {
      return this.calculateStatisticalPriceRange(location, type);
    }
    
    prices.sort((a, b) => a - b);
    
    const min = prices[0] || 0;
    const max = prices[prices.length - 1] || 0;
    const average = prices.reduce((sum, price) => sum + price, 0) / prices.length;
    
    return {
      min,
      max,
      average,
      confidence: Math.min(0.9, prices.length / 10) // Higher confidence with more data
    };
  }

  /**
   * Get fallback suggestions using rule-based logic
   */
  private async getFallbackSuggestions(criteria: UserCriteria): Promise<PropertySuggestion[]> {
    logger.info('🔄 Generating rule-based fallback suggestions');
    
    const properties = await this.getRelevantProperties(criteria);
    
    return properties.slice(0, 5).map(property => {
      let matchScore = 70; // Base score
      const reasons: string[] = [];
      
      // Budget matching
      if (criteria.budget && property.price) {
        if (property.price <= criteria.budget) {
          matchScore += 15;
          reasons.push('السعر مناسب للميزانية');
        } else if (property.price <= criteria.budget * 1.1) {
          matchScore += 10;
          reasons.push('السعر قريب من الميزانية');
        }
      }
      
      // Location matching
      if (criteria.preferredAreas && property.location) {
        const isPreferredArea = criteria.preferredAreas.some(area => 
          property.location!.area.includes(area) || area.includes(property.location!.area)
        );
        if (isPreferredArea) {
          matchScore += 10;
          reasons.push('موقع مفضل');
        }
      }
      
      // Add default reasons if none found
      if (reasons.length === 0) {
        reasons.push('عقار مناسب للمعايير', 'موقع جيد', 'مواصفات مناسبة');
      }
      
      return {
        property,
        matchScore: Math.min(100, matchScore),
        reasons
      };
    });
  }

  /**
   * Ensure service is initialized
   */
  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new Error('AI Service not initialized. Call initialize() first.');
    }
  }
}

// Export singleton instance
export const aiService = new AIService();