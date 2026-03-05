import { logger } from '../utils/logger';

/**
 * Cache Entry Interface
 */
interface CacheEntry<T> {
  data: T;
  expiresAt: number;
  createdAt: number;
}

/**
 * Cache Service Implementation
 * Simple in-memory cache with TTL support
 * For production, consider using Redis for distributed caching
 */
export class CacheService {
  private static instance: CacheService;
  private cache = new Map<string, CacheEntry<any>>();
  private cleanupInterval: NodeJS.Timeout | null = null;
  private readonly defaultTTL = 5 * 60 * 1000; // 5 minutes default TTL

  private constructor() {
    // Start cleanup interval
    this.startCleanupInterval();
  }

  /**
   * Get singleton instance of CacheService
   */
  public static getInstance(): CacheService {
    if (!CacheService.instance) {
      CacheService.instance = new CacheService();
    }
    return CacheService.instance;
  }

  /**
   * Set cache entry
   * @param key - Cache key
   * @param data - Data to cache
   * @param ttlMs - Time to live in milliseconds (optional)
   */
  public set<T>(key: string, data: T, ttlMs?: number): void {
    try {
      const now = Date.now();
      const ttl = ttlMs || this.defaultTTL;
      
      const entry: CacheEntry<T> = {
        data,
        expiresAt: now + ttl,
        createdAt: now
      };

      this.cache.set(key, entry);
      logger.debug(`📦 Cache SET: ${key} (TTL: ${ttl}ms)`);
    } catch (error) {
      logger.error('❌ Error setting cache entry:', error);
    }
  }

  /**
   * Get cache entry
   * @param key - Cache key
   * @returns Cached data or null if not found/expired
   */
  public get<T>(key: string): T | null {
    try {
      const entry = this.cache.get(key);
      
      if (!entry) {
        logger.debug(`📦 Cache MISS: ${key}`);
        return null;
      }

      const now = Date.now();
      
      if (now > entry.expiresAt) {
        // Entry expired, remove it
        this.cache.delete(key);
        logger.debug(`📦 Cache EXPIRED: ${key}`);
        return null;
      }

      logger.debug(`📦 Cache HIT: ${key}`);
      return entry.data as T;
    } catch (error) {
      logger.error('❌ Error getting cache entry:', error);
      return null;
    }
  }

  /**
   * Delete cache entry
   * @param key - Cache key
   * @returns True if entry was deleted, false if not found
   */
  public delete(key: string): boolean {
    try {
      const deleted = this.cache.delete(key);
      if (deleted) {
        logger.debug(`📦 Cache DELETE: ${key}`);
      }
      return deleted;
    } catch (error) {
      logger.error('❌ Error deleting cache entry:', error);
      return false;
    }
  }

  /**
   * Check if cache entry exists and is not expired
   * @param key - Cache key
   * @returns True if entry exists and is valid
   */
  public has(key: string): boolean {
    try {
      const entry = this.cache.get(key);
      
      if (!entry) {
        return false;
      }

      const now = Date.now();
      
      if (now > entry.expiresAt) {
        // Entry expired, remove it
        this.cache.delete(key);
        return false;
      }

      return true;
    } catch (error) {
      logger.error('❌ Error checking cache entry:', error);
      return false;
    }
  }

  /**
   * Clear all cache entries
   */
  public clear(): void {
    try {
      const size = this.cache.size;
      this.cache.clear();
      logger.info(`📦 Cache cleared: ${size} entries removed`);
    } catch (error) {
      logger.error('❌ Error clearing cache:', error);
    }
  }

  /**
   * Get cache statistics
   * @returns Cache statistics
   */
  public getStats(): {
    totalEntries: number;
    expiredEntries: number;
    memoryUsage: string;
  } {
    try {
      const now = Date.now();
      let expiredCount = 0;
      
      for (const [key, entry] of this.cache.entries()) {
        if (now > entry.expiresAt) {
          expiredCount++;
        }
      }

      // Rough memory usage estimation
      const memoryUsage = `${Math.round(this.cache.size * 0.1)}KB (estimated)`;

      return {
        totalEntries: this.cache.size,
        expiredEntries: expiredCount,
        memoryUsage
      };
    } catch (error) {
      logger.error('❌ Error getting cache stats:', error);
      return {
        totalEntries: 0,
        expiredEntries: 0,
        memoryUsage: '0KB'
      };
    }
  }

  /**
   * Get or set cache entry with a factory function
   * @param key - Cache key
   * @param factory - Function to generate data if not cached
   * @param ttlMs - Time to live in milliseconds (optional)
   * @returns Cached or newly generated data
   */
  public async getOrSet<T>(
    key: string, 
    factory: () => Promise<T>, 
    ttlMs?: number
  ): Promise<T> {
    try {
      // Try to get from cache first
      const cached = this.get<T>(key);
      if (cached !== null) {
        return cached;
      }

      // Generate new data
      logger.debug(`📦 Cache GENERATE: ${key}`);
      const data = await factory();
      
      // Cache the result
      this.set(key, data, ttlMs);
      
      return data;
    } catch (error) {
      logger.error('❌ Error in getOrSet:', error);
      throw error;
    }
  }

  /**
   * Generate cache key for properties
   * @param filters - Property filters
   * @returns Cache key
   */
  public generatePropertyKey(filters?: any): string {
    if (!filters) {
      return 'properties:all';
    }
    
    const sortedFilters = Object.keys(filters)
      .sort()
      .reduce((result: any, key) => {
        result[key] = filters[key];
        return result;
      }, {});
    
    const filterString = JSON.stringify(sortedFilters);
    const hash = this.simpleHash(filterString);
    
    return `properties:${hash}`;
  }

  /**
   * Generate cache key for analytics
   * @param type - Analytics type
   * @param period - Time period (optional)
   * @returns Cache key
   */
  public generateAnalyticsKey(type: string, period?: { start: Date; end: Date }): string {
    if (!period) {
      return `analytics:${type}:all`;
    }
    
    const periodString = `${period.start.getTime()}-${period.end.getTime()}`;
    return `analytics:${type}:${periodString}`;
  }

  /**
   * Generate cache key for AI suggestions
   * @param criteria - User criteria
   * @returns Cache key
   */
  public generateAIKey(criteria: any): string {
    const sortedCriteria = Object.keys(criteria)
      .sort()
      .reduce((result: any, key) => {
        result[key] = criteria[key];
        return result;
      }, {});
    
    const criteriaString = JSON.stringify(sortedCriteria);
    const hash = this.simpleHash(criteriaString);
    
    return `ai:suggestions:${hash}`;
  }

  /**
   * Invalidate cache entries by pattern
   * @param pattern - Pattern to match (simple string contains)
   */
  public invalidatePattern(pattern: string): number {
    try {
      let deletedCount = 0;
      
      for (const key of this.cache.keys()) {
        if (key.includes(pattern)) {
          this.cache.delete(key);
          deletedCount++;
        }
      }
      
      if (deletedCount > 0) {
        logger.info(`📦 Cache invalidated: ${deletedCount} entries matching pattern "${pattern}"`);
      }
      
      return deletedCount;
    } catch (error) {
      logger.error('❌ Error invalidating cache pattern:', error);
      return 0;
    }
  }

  /**
   * Warm up cache with common queries
   */
  public async warmUp(): Promise<void> {
    try {
      logger.info('🔥 Warming up cache...');
      
      // This would typically pre-load common queries
      // For now, just log that warmup was called
      
      logger.info('✅ Cache warmup completed');
    } catch (error) {
      logger.error('❌ Error warming up cache:', error);
    }
  }

  /**
   * Shutdown cache service
   */
  public shutdown(): void {
    try {
      if (this.cleanupInterval) {
        clearInterval(this.cleanupInterval);
        this.cleanupInterval = null;
      }
      
      this.clear();
      logger.info('📦 Cache service shutdown completed');
    } catch (error) {
      logger.error('❌ Error shutting down cache service:', error);
    }
  }

  // ================================
  // Private Helper Methods
  // ================================

  /**
   * Start cleanup interval to remove expired entries
   */
  private startCleanupInterval(): void {
    // Run cleanup every 5 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 5 * 60 * 1000);
  }

  /**
   * Clean up expired cache entries
   */
  private cleanup(): void {
    try {
      const now = Date.now();
      let cleanedCount = 0;
      
      for (const [key, entry] of this.cache.entries()) {
        if (now > entry.expiresAt) {
          this.cache.delete(key);
          cleanedCount++;
        }
      }
      
      if (cleanedCount > 0) {
        logger.debug(`📦 Cache cleanup: ${cleanedCount} expired entries removed`);
      }
    } catch (error) {
      logger.error('❌ Error during cache cleanup:', error);
    }
  }

  /**
   * Simple hash function for cache keys
   * @param str - String to hash
   * @returns Hash string
   */
  private simpleHash(str: string): string {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    return Math.abs(hash).toString(36);
  }
}

// Export singleton instance
export const cacheService = CacheService.getInstance();
export default cacheService;