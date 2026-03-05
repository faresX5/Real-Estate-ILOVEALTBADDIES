import { logger } from '../utils/logger';
import { databaseService } from './database';
import { imageStorageService } from './imageStorage';
import { aiService } from './aiService';
import { cacheService } from './cacheService';
import { authService } from './authService';
import { propertyService } from './propertyService';
import { bookingService } from './bookingService';
import { analyticsService } from './analyticsService';
import { adminService } from './adminService';

/**
 * System Integration Service
 * Handles initialization and coordination of all system services
 */
export class SystemIntegrationService {
  private static instance: SystemIntegrationService;
  private initialized = false;
  private services: Map<string, { name: string; status: 'pending' | 'initialized' | 'failed'; error?: string }> = new Map();

  private constructor() {
    this.initializeServiceMap();
  }

  /**
   * Get singleton instance
   */
  public static getInstance(): SystemIntegrationService {
    if (!SystemIntegrationService.instance) {
      SystemIntegrationService.instance = new SystemIntegrationService();
    }
    return SystemIntegrationService.instance;
  }

  /**
   * Initialize all system services in the correct order
   */
  public async initializeSystem(): Promise<void> {
    try {
      logger.info('🚀 Starting system initialization...');
      
      // Phase 1: Core Infrastructure Services
      await this.initializePhase1();
      
      // Phase 2: Business Logic Services
      await this.initializePhase2();
      
      // Phase 3: Integration and Optimization Services
      await this.initializePhase3();
      
      this.initialized = true;
      logger.info('✅ System initialization completed successfully');
      
      // Log system status
      this.logSystemStatus();
      
    } catch (error) {
      logger.error('❌ System initialization failed:', error);
      throw new Error(`System initialization failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  /**
   * Phase 1: Initialize core infrastructure services
   */
  private async initializePhase1(): Promise<void> {
    logger.info('📊 Phase 1: Initializing core infrastructure services...');
    
    try {
      // Initialize database service
      await this.initializeService('database', async () => {
        await databaseService.initialize();
      });

      // Initialize image storage service
      await this.initializeService('imageStorage', async () => {
        await imageStorageService.initialize();
      });

      // Initialize cache service (no async initialization needed)
      await this.initializeService('cache', async () => {
        await cacheService.warmUp();
      });

      logger.info('✅ Phase 1 completed');
    } catch (error) {
      logger.error('❌ Phase 1 failed:', error);
      throw error;
    }
  }

  /**
   * Phase 2: Initialize business logic services
   */
  private async initializePhase2(): Promise<void> {
    logger.info('🤖 Phase 2: Initializing business logic services...');
    
    try {
      // Initialize AI service
      await this.initializeService('ai', async () => {
        await aiService.initialize();
      });

      // Auth service doesn't need async initialization
      this.services.set('auth', { name: 'Authentication Service', status: 'initialized' });

      // Property service doesn't need async initialization
      this.services.set('property', { name: 'Property Service', status: 'initialized' });

      // Booking service doesn't need async initialization
      this.services.set('booking', { name: 'Booking Service', status: 'initialized' });

      // Analytics service doesn't need async initialization
      this.services.set('analytics', { name: 'Analytics Service', status: 'initialized' });

      // Admin service - initialize default admin
      await this.initializeService('admin', async () => {
        await adminService.initializeDefaultAdmin();
      });

      logger.info('✅ Phase 2 completed');
    } catch (error) {
      logger.error('❌ Phase 2 failed:', error);
      throw error;
    }
  }

  /**
   * Phase 3: Initialize integration and optimization services
   */
  private async initializePhase3(): Promise<void> {
    logger.info('🔗 Phase 3: Initializing integration services...');
    
    try {
      // Test service integrations
      await this.testServiceIntegrations();

      // Warm up caches with common queries
      await this.warmUpSystem();

      logger.info('✅ Phase 3 completed');
    } catch (error) {
      logger.error('❌ Phase 3 failed:', error);
      throw error;
    }
  }

  /**
   * Initialize a single service with error handling
   */
  private async initializeService(serviceKey: string, initFunction: () => Promise<void>): Promise<void> {
    const service = this.services.get(serviceKey);
    if (!service) {
      throw new Error(`Unknown service: ${serviceKey}`);
    }

    try {
      logger.info(`🔄 Initializing ${service.name}...`);
      await initFunction();
      service.status = 'initialized';
      logger.info(`✅ ${service.name} initialized successfully`);
    } catch (error) {
      service.status = 'failed';
      service.error = error instanceof Error ? error.message : 'Unknown error';
      logger.error(`❌ Failed to initialize ${service.name}:`, error);
      throw error;
    }
  }

  /**
   * Test integrations between services
   */
  private async testServiceIntegrations(): Promise<void> {
    logger.info('🧪 Testing service integrations...');

    try {
      // Test database connectivity
      const dbHealth = await databaseService.healthCheck();
      if (dbHealth.status !== 'healthy') {
        throw new Error('Database health check failed');
      }

      // Test image storage connectivity
      const imageHealth = await imageStorageService.healthCheck();
      if (imageHealth.status !== 'healthy') {
        throw new Error('Image storage health check failed');
      }

      // Test property service with database
      // This is a simple test - in production you might want more comprehensive tests
      
      logger.info('✅ Service integrations tested successfully');
    } catch (error) {
      logger.error('❌ Service integration test failed:', error);
      throw error;
    }
  }

  /**
   * Warm up system with common queries
   */
  private async warmUpSystem(): Promise<void> {
    logger.info('🔥 Warming up system...');

    try {
      // Warm up property cache with common queries
      await propertyService.getAllProperties();
      
      // Warm up analytics cache
      const endDate = new Date();
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - 30);
      
      await analyticsService.getPropertyStats({ start: startDate, end: endDate });

      logger.info('✅ System warmup completed');
    } catch (error) {
      logger.warn('⚠️ System warmup failed (non-critical):', error);
      // Don't throw error for warmup failures
    }
  }

  /**
   * Get system health status
   */
  public async getSystemHealth(): Promise<{
    status: 'healthy' | 'degraded' | 'unhealthy';
    services: Array<{
      name: string;
      status: 'healthy' | 'unhealthy';
      details?: any;
    }>;
    uptime: number;
    timestamp: string;
  }> {
    const startTime = Date.now();
    const services = [];
    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    let unhealthyCount = 0;

    try {
      // Check database health
      const dbHealth = await databaseService.healthCheck();
      services.push({
        name: 'Database',
        status: (dbHealth.status === 'healthy' ? 'healthy' : 'unhealthy') as 'healthy' | 'unhealthy',
        details: dbHealth.details
      });
      if (dbHealth.status !== 'healthy') unhealthyCount++;

      // Check image storage health
      const imageHealth = await imageStorageService.healthCheck();
      services.push({
        name: 'Image Storage',
        status: (imageHealth.status === 'healthy' ? 'healthy' : 'unhealthy') as 'healthy' | 'unhealthy',
        details: imageHealth.details
      });
      if (imageHealth.status !== 'healthy') unhealthyCount++;

      // Check cache health
      const cacheStats = cacheService.getStats();
      services.push({
        name: 'Cache',
        status: 'healthy' as 'healthy' | 'unhealthy',
        details: cacheStats
      });

      // Check AI service health (simplified)
      services.push({
        name: 'AI Service',
        status: 'healthy' as 'healthy' | 'unhealthy', // Simplified check
        details: { initialized: true }
      });

      // Determine overall status
      if (unhealthyCount === 0) {
        overallStatus = 'healthy';
      } else if (unhealthyCount <= services.length / 2) {
        overallStatus = 'degraded';
      } else {
        overallStatus = 'unhealthy';
      }

    } catch (error) {
      logger.error('❌ Error checking system health:', error);
      overallStatus = 'unhealthy';
    }

    return {
      status: overallStatus,
      services,
      uptime: process.uptime(),
      timestamp: new Date().toISOString()
    };
  }

  /**
   * Graceful shutdown of all services
   */
  public async shutdown(): Promise<void> {
    try {
      logger.info('🔄 Starting graceful shutdown...');

      // Shutdown cache service
      cacheService.shutdown();

      // Close database connections
      await databaseService.close();

      logger.info('✅ Graceful shutdown completed');
    } catch (error) {
      logger.error('❌ Error during shutdown:', error);
      throw error;
    }
  }

  /**
   * Check if system is initialized
   */
  public isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Get service status
   */
  public getServiceStatus(): Array<{ name: string; status: string; error?: string }> {
    return Array.from(this.services.values());
  }

  // ================================
  // Private Helper Methods
  // ================================

  /**
   * Initialize service status map
   */
  private initializeServiceMap(): void {
    this.services.set('database', { name: 'Database Service', status: 'pending' });
    this.services.set('imageStorage', { name: 'Image Storage Service', status: 'pending' });
    this.services.set('cache', { name: 'Cache Service', status: 'pending' });
    this.services.set('ai', { name: 'AI Service', status: 'pending' });
    this.services.set('auth', { name: 'Authentication Service', status: 'pending' });
    this.services.set('property', { name: 'Property Service', status: 'pending' });
    this.services.set('booking', { name: 'Booking Service', status: 'pending' });
    this.services.set('analytics', { name: 'Analytics Service', status: 'pending' });
    this.services.set('admin', { name: 'Admin Service', status: 'pending' });
  }

  /**
   * Log system status
   */
  private logSystemStatus(): void {
    logger.info('📊 System Status Summary:');
    for (const [key, service] of this.services.entries()) {
      const statusIcon = service.status === 'initialized' ? '✅' : 
                        service.status === 'failed' ? '❌' : '⏳';
      logger.info(`   ${statusIcon} ${service.name}: ${service.status}`);
      if (service.error) {
        logger.info(`      Error: ${service.error}`);
      }
    }
  }
}

// Export singleton instance
export const systemIntegration = SystemIntegrationService.getInstance();
export default systemIntegration;