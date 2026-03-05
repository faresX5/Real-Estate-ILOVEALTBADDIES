import { v2 as cloudinary } from 'cloudinary';
import { logger } from '../utils/logger';

// Cloudinary configuration
const cloudinaryConfig = {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || '',
  api_key: process.env.CLOUDINARY_API_KEY || '',
  api_secret: process.env.CLOUDINARY_API_SECRET || '',
  secure: true
};

// Validate Cloudinary configuration
const validateCloudinaryConfig = (): void => {
  const requiredVars = ['CLOUDINARY_CLOUD_NAME', 'CLOUDINARY_API_KEY', 'CLOUDINARY_API_SECRET'];
  const missingVars = requiredVars.filter(varName => !process.env[varName]);
  
  if (missingVars.length > 0) {
    throw new Error(`Missing required Cloudinary environment variables: ${missingVars.join(', ')}`);
  }
};

// Initialize Cloudinary
try {
  // Only validate in production, not in test environment
  if (process.env.NODE_ENV !== 'test') {
    validateCloudinaryConfig();
  }
  cloudinary.config(cloudinaryConfig);
  logger.info('✅ Cloudinary configured successfully');
} catch (error) {
  if (process.env.NODE_ENV !== 'test') {
    logger.error('❌ Failed to configure Cloudinary:', error);
    throw new Error(`Cloudinary configuration failed: ${error}`);
  } else {
    logger.warn('⚠️ Cloudinary configuration skipped in test environment');
  }
}

// Test Cloudinary connection
export const testCloudinaryConnection = async (): Promise<boolean> => {
  try {
    // Test connection by getting account details
    const result = await cloudinary.api.ping();
    if (result.status === 'ok') {
      logger.info('✅ Cloudinary connection test successful');
      return true;
    } else {
      logger.error('❌ Cloudinary connection test failed: Invalid response');
      return false;
    }
  } catch (error) {
    logger.error('❌ Cloudinary connection test failed:', error);
    return false;
  }
};

// Cloudinary upload options for real estate images
export const getUploadOptions = (folder: string = 'real-estate') => ({
  folder,
  resource_type: 'image' as const,
  allowed_formats: ['jpg', 'jpeg', 'png', 'webp'],
  transformation: [
    {
      quality: 'auto:good',
      fetch_format: 'auto'
    }
  ],
  eager: [
    // Generate different sizes for responsive images
    { width: 300, height: 200, crop: 'fill', quality: 'auto:good' }, // Thumbnail
    { width: 800, height: 600, crop: 'fill', quality: 'auto:good' }, // Medium
    { width: 1200, height: 900, crop: 'fill', quality: 'auto:good' } // Large
  ],
  eager_async: true
});

// Cloudinary deletion options
export const getDestroyOptions = () => ({
  resource_type: 'image' as const,
  invalidate: true
});

export { cloudinary };
export default cloudinary;