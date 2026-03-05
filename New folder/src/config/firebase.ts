import admin from 'firebase-admin';
import { config, validateConfig } from './index';
import { logger } from '../utils/logger';

// Validate configuration before initializing Firebase
validateConfig();

// Firebase Admin SDK configuration (Firestore only - no Storage)
const firebaseConfig = {
  type: 'service_account',
  project_id: config.firebase.projectId,
  private_key: config.firebase.privateKey,
  client_email: config.firebase.clientEmail,
};

// Initialize Firebase Admin SDK (Firestore only)
let firebaseApp: admin.app.App;

try {
  firebaseApp = admin.initializeApp({
    credential: admin.credential.cert(firebaseConfig as admin.ServiceAccount),
    // Note: No storageBucket - we're using Firestore only (free tier)
  });
  
  logger.info('✅ Firebase Admin SDK initialized successfully (Firestore only)');
} catch (error) {
  logger.error('❌ Failed to initialize Firebase Admin SDK:', error);
  throw new Error(`Firebase initialization failed: ${error}`);
}

// Firestore database instance
export const db = admin.firestore();

// Firebase Auth instance (for user management) - only initialize if needed
export const getAuth = () => {
  try {
    return admin.auth();
  } catch (error) {
    logger.warn('⚠️ Firebase Auth not available in test environment');
    return null;
  }
};

// Test database connection
export const testConnection = async (): Promise<boolean> => {
  try {
    // Try to read from a test collection
    const testDoc = await db.collection('_health_check').doc('test').get();
    logger.info('✅ Firestore connection test successful');
    return true;
  } catch (error) {
    logger.error('❌ Firestore connection test failed:', error);
    return false;
  }
};

// Initialize collections with proper indexes
export const initializeCollections = async (): Promise<void> => {
  try {
    // Create initial collections if they don't exist
    const collections = ['properties', 'bookings', 'users', 'analytics'];
    
    for (const collectionName of collections) {
      const collection = db.collection(collectionName);
      // Create a dummy document to initialize the collection
      const dummyDoc = collection.doc('_init');
      await dummyDoc.set({ 
        initialized: true, 
        createdAt: admin.firestore.FieldValue.serverTimestamp() 
      });
      await dummyDoc.delete(); // Clean up the dummy document
    }
    
    logger.info('✅ Firestore collections initialized successfully');
  } catch (error) {
    logger.error('❌ Failed to initialize Firestore collections:', error);
    throw error;
  }
};

// Firestore helper functions
export const firestoreHelpers = {
  // Convert Firestore timestamp to Date
  timestampToDate: (timestamp: admin.firestore.Timestamp): Date => {
    return timestamp.toDate();
  },
  
  // Convert Date to Firestore timestamp
  dateToTimestamp: (date: Date): admin.firestore.Timestamp => {
    return admin.firestore.Timestamp.fromDate(date);
  },
  
  // Get server timestamp
  serverTimestamp: () => admin.firestore.FieldValue.serverTimestamp(),
  
  // Batch operations helper
  createBatch: () => db.batch(),
  
  // Transaction helper
  runTransaction: <T>(updateFunction: (transaction: admin.firestore.Transaction) => Promise<T>) => {
    return db.runTransaction(updateFunction);
  }
};

// Export Firebase app instance
export { firebaseApp };
export default db;