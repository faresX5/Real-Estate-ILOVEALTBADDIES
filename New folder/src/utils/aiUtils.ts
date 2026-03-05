import { aiService } from '../services/aiService';
import { logger } from './logger';
import { config } from '../config';

/**
 * AI Service utilities for initialization and health checks
 */
export class AIUtils {
  private static initializationPromise: Promise<void> | null = null;
  private static isHealthy = false;
  private static lastHealthCheck = 0;
  private static readonly HEALTH_CHECK_INTERVAL = 5 * 60 * 1000; // 5 minutes

  /**
   * Initialize AI service with proper error handling
   */
  static async initializeAIService(): Promise<boolean> {
    if (this.initializationPromise) {
      try {
        await this.initializationPromise;
        return this.isHealthy;
      } catch (error) {
        return false;
      }
    }

    this.initializationPromise = this.performInitialization();
    
    try {
      await this.initializationPromise;
      return this.isHealthy;
    } catch (error) {
      logger.error('❌ AI Service initialization failed:', error);
      return false;
    }
  }

  /**
   * Perform the actual initialization
   */
  private static async performInitialization(): Promise<void> {
    try {
      logger.info('🤖 Starting AI Service initialization...');
      
      // Check if API key is configured
      if (!config.deepseek.apiKey) {
        throw new Error('DeepSeek API key not configured');
      }
      
      // Initialize the service
      await aiService.initialize();
      
      this.isHealthy = true;
      this.lastHealthCheck = Date.now();
      
      logger.info('✅ AI Service initialized successfully');
    } catch (error) {
      this.isHealthy = false;
      logger.error('❌ AI Service initialization failed:', error);
      throw error;
    }
  }

  /**
   * Check if AI service is healthy and available
   */
  static async checkAIHealth(): Promise<boolean> {
    const now = Date.now();
    
    // Return cached result if recent
    if (this.isHealthy && (now - this.lastHealthCheck) < this.HEALTH_CHECK_INTERVAL) {
      return true;
    }
    
    try {
      // Perform health check
      logger.info('🔍 Performing AI service health check...');
      
      if (!this.isHealthy) {
        // Try to reinitialize if not healthy
        return await this.initializeAIService();
      }
      
      // Test with a simple request
      const testCriteria = {
        budget: 500000,
        preferredAreas: ['test']
      };
      
      // This will test the full pipeline including DeepSeek API
      await aiService.getSuggestions(testCriteria);
      
      this.isHealthy = true;
      this.lastHealthCheck = now;
      
      logger.info('✅ AI service health check passed');
      return true;
      
    } catch (error) {
      this.isHealthy = false;
      logger.warn('⚠️ AI service health check failed:', error);
      return false;
    }
  }

  /**
   * Get AI service status information
   */
  static getAIStatus(): {
    isHealthy: boolean;
    lastHealthCheck: Date | null;
    apiKeyConfigured: boolean;
    baseUrlConfigured: boolean;
  } {
    return {
      isHealthy: this.isHealthy,
      lastHealthCheck: this.lastHealthCheck > 0 ? new Date(this.lastHealthCheck) : null,
      apiKeyConfigured: !!config.deepseek.apiKey,
      baseUrlConfigured: !!config.deepseek.baseUrl
    };
  }

  /**
   * Safely execute AI operation with fallback
   */
  static async safeAIOperation<T>(
    operation: () => Promise<T>,
    fallback: () => Promise<T>,
    operationName: string
  ): Promise<T> {
    try {
      // Check if AI is healthy
      const isHealthy = await this.checkAIHealth();
      
      if (!isHealthy) {
        logger.warn(`⚠️ AI service not healthy, using fallback for ${operationName}`);
        return await fallback();
      }
      
      // Execute AI operation
      const result = await operation();
      logger.info(`✅ AI operation ${operationName} completed successfully`);
      return result;
      
    } catch (error) {
      logger.error(`❌ AI operation ${operationName} failed:`, error);
      logger.info(`🔄 Falling back to non-AI implementation for ${operationName}`);
      
      try {
        return await fallback();
      } catch (fallbackError) {
        logger.error(`❌ Fallback for ${operationName} also failed:`, fallbackError);
        throw new Error(`Both AI and fallback operations failed for ${operationName}`);
      }
    }
  }

  /**
   * Format AI response for better readability
   */
  static formatAIResponse(response: string): string {
    return response
      .trim()
      .replace(/\n\s*\n/g, '\n') // Remove extra line breaks
      .replace(/^\*+\s*/, '') // Remove leading asterisks
      .replace(/\*+\s*$/, '') // Remove trailing asterisks
      .replace(/\s+/g, ' ') // Normalize whitespace
      .substring(0, 2000); // Limit length
  }

  /**
   * Extract structured data from AI response
   */
  static extractStructuredData(response: string, patterns: { [key: string]: RegExp }): { [key: string]: string | null } {
    const result: { [key: string]: string | null } = {};
    
    for (const [key, pattern] of Object.entries(patterns)) {
      const match = response.match(pattern);
      result[key] = match && match[1] ? match[1] : null;
    }
    
    return result;
  }

  /**
   * Validate AI response quality
   */
  static validateAIResponse(response: string, minLength = 20, maxLength = 5000): boolean {
    if (!response || typeof response !== 'string') {
      return false;
    }
    
    const trimmed = response.trim();
    
    if (trimmed.length < minLength || trimmed.length > maxLength) {
      return false;
    }
    
    // Check for common error patterns
    const errorPatterns = [
      /error/i,
      /failed/i,
      /unable/i,
      /cannot/i,
      /sorry/i
    ];
    
    const hasErrors = errorPatterns.some(pattern => pattern.test(trimmed));
    
    return !hasErrors;
  }

  /**
   * Create AI request with standard parameters
   */
  static createStandardAIRequest(
    systemPrompt: string,
    userPrompt: string,
    options: {
      temperature?: number;
      maxTokens?: number;
      model?: string;
    } = {}
  ) {
    return {
      model: options.model || 'deepseek-chat',
      messages: [
        { role: 'system' as const, content: systemPrompt },
        { role: 'user' as const, content: userPrompt }
      ],
      temperature: options.temperature ?? 0.7,
      max_tokens: options.maxTokens ?? 1000,
      top_p: 1,
      frequency_penalty: 0,
      presence_penalty: 0
    };
  }

  /**
   * Reset AI service state (useful for testing)
   */
  static resetAIService(): void {
    this.initializationPromise = null;
    this.isHealthy = false;
    this.lastHealthCheck = 0;
  }
}

/**
 * Middleware function to check AI availability
 */
export const checkAIAvailability = async (req: any, res: any, next: any) => {
  try {
    const isHealthy = await AIUtils.checkAIHealth();
    
    if (!isHealthy) {
      logger.warn('⚠️ AI service not available, request will use fallback methods');
      req.aiAvailable = false;
    } else {
      req.aiAvailable = true;
    }
    
    next();
  } catch (error) {
    logger.error('❌ Error checking AI availability:', error);
    req.aiAvailable = false;
    next();
  }
};

/**
 * Express route handler for AI status endpoint
 */
export const getAIStatus = (req: any, res: any) => {
  const status = AIUtils.getAIStatus();
  
  res.json({
    success: true,
    data: {
      ...status,
      timestamp: new Date().toISOString()
    }
  });
};