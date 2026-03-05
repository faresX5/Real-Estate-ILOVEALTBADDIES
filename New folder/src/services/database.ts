import { db, firestoreHelpers } from '../config/firebase';
import { logger } from '../utils/logger';
import admin from 'firebase-admin';

/**
 * Database Connection Service
 * Manages Firestore database connections and operations
 * Focuses on Firestore only (free tier) - no Firebase Storage
 */
export class DatabaseService {
  private static instance: DatabaseService;
  private isConnected: boolean = false;
  private connectionRetries: number = 0;
  private readonly maxRetries: number = 3;

  private constructor() {}

  /**
   * Get singleton instance of DatabaseService
   */
  public static getInstance(): DatabaseService {
    if (!DatabaseService.instance) {
      DatabaseService.instance = new DatabaseService();
    }
    return DatabaseService.instance;
  }

  /**
   * Initialize database connection and verify connectivity
   */
  public async initialize(): Promise<void> {
    try {
      logger.info('🔄 Initializing Firestore database connection...');
      
      // Test the connection
      await this.testConnection();
      
      // Initialize collections
      await this.initializeCollections();
      
      this.isConnected = true;
      this.connectionRetries = 0;
      
      logger.info('✅ Database service initialized successfully');
    } catch (error) {
      this.isConnected = false;
      this.connectionRetries++;
      
      logger.error(`❌ Database initialization failed (attempt ${this.connectionRetries}/${this.maxRetries}):`, error);
      
      if (this.connectionRetries < this.maxRetries) {
        logger.info(`🔄 Retrying database connection in 5 seconds...`);
        await this.delay(5000);
        return this.initialize();
      } else {
        throw new Error(`Database initialization failed after ${this.maxRetries} attempts: ${error}`);
      }
    }
  }

  /**
   * Test database connectivity
   */
  public async testConnection(): Promise<boolean> {
    try {
      // Try to read from a test collection
      const testDoc = await db.collection('_health_check').doc('connection_test').get();
      
      // Try to write a test document
      await db.collection('_health_check').doc('connection_test').set({
        timestamp: firestoreHelpers.serverTimestamp(),
        status: 'connected',
        testId: Math.random().toString(36).substring(7)
      });
      
      logger.info('✅ Firestore connection test successful');
      return true;
    } catch (error) {
      logger.error('❌ Firestore connection test failed:', error);
      throw new Error(`Database connection test failed: ${error}`);
    }
  }

  /**
   * Initialize required collections with proper structure
   */
  private async initializeCollections(): Promise<void> {
    try {
      const collections = [
        'properties',
        'bookings', 
        'users',
        'analytics',
        'ai_suggestions',
        'visitor_logs'
      ];
      
      logger.info('🔄 Initializing Firestore collections...');
      
      for (const collectionName of collections) {
        await this.ensureCollectionExists(collectionName);
      }
      
      logger.info('✅ All Firestore collections initialized successfully');
    } catch (error) {
      logger.error('❌ Failed to initialize Firestore collections:', error);
      throw error;
    }
  }

  /**
   * Ensure a collection exists by creating a temporary document
   */
  private async ensureCollectionExists(collectionName: string): Promise<void> {
    try {
      const collection = db.collection(collectionName);
      const tempDocId = '_init_' + Date.now();
      
      // Create a temporary document to initialize the collection
      await collection.doc(tempDocId).set({
        _initialized: true,
        _createdAt: firestoreHelpers.serverTimestamp(),
        _tempDoc: true
      });
      
      // Immediately delete the temporary document
      await collection.doc(tempDocId).delete();
      
      logger.debug(`✅ Collection '${collectionName}' initialized`);
    } catch (error) {
      logger.error(`❌ Failed to initialize collection '${collectionName}':`, error);
      throw error;
    }
  }

  /**
   * Get database instance
   */
  public getDatabase(): admin.firestore.Firestore {
    if (!this.isConnected) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    return db;
  }

  /**
   * Check if database is connected
   */
  public isDbConnected(): boolean {
    return this.isConnected;
  }

  /**
   * Get Firestore helpers
   */
  public getHelpers() {
    return firestoreHelpers;
  }

  /**
   * Perform health check
   */
  public async healthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    timestamp: Date;
    details: {
      connected: boolean;
      latency?: number;
      error?: string;
    };
  }> {
    const startTime = Date.now();
    
    try {
      await this.testConnection();
      const latency = Date.now() - startTime;
      
      return {
        status: 'healthy',
        timestamp: new Date(),
        details: {
          connected: true,
          latency
        }
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        timestamp: new Date(),
        details: {
          connected: false,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Gracefully close database connections
   */
  public async close(): Promise<void> {
    try {
      // Firestore doesn't require explicit closing, but we can clean up
      this.isConnected = false;
      logger.info('✅ Database service closed gracefully');
    } catch (error) {
      logger.error('❌ Error closing database service:', error);
      throw error;
    }
  }

  /**
   * Utility method to add delay
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Get collection reference with error handling
   */
  public getCollection(name: string): admin.firestore.CollectionReference {
    if (!this.isConnected) {
      throw new Error('Database not initialized. Call initialize() first.');
    }
    
    return db.collection(name);
  }

  /**
   * Execute batch operations safely
   */
  public async executeBatch(operations: (batch: admin.firestore.WriteBatch) => void): Promise<void> {
    if (!this.isConnected) {
      throw new Error('Database not initialized. Call initialize() first.');
    }

    try {
      const batch = firestoreHelpers.createBatch();
      operations(batch);
      await batch.commit();
      logger.debug('✅ Batch operation completed successfully');
    } catch (error) {
      logger.error('❌ Batch operation failed:', error);
      throw error;
    }
  }

  /**
   * Execute transaction safely
   */
  public async executeTransaction<T>(
    operation: (transaction: admin.firestore.Transaction) => Promise<T>
  ): Promise<T> {
    if (!this.isConnected) {
      throw new Error('Database not initialized. Call initialize() first.');
    }

    try {
      const result = await firestoreHelpers.runTransaction(operation);
      logger.debug('✅ Transaction completed successfully');
      return result;
    } catch (error) {
      logger.error('❌ Transaction failed:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const databaseService = DatabaseService.getInstance();
export default databaseService;