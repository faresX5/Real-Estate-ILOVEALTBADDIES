import { cloudinary, getUploadOptions, getDestroyOptions, testCloudinaryConnection } from '../config/cloudinary';
import { imageProcessingService } from './imageProcessing';
import { config } from '../config';
import { logger } from '../utils/logger';
import { UploadApiResponse, UploadApiErrorResponse } from 'cloudinary';

/**
 * Image Storage Service using Cloudinary
 * Handles image upload, deletion, and URL generation
 */
export class ImageStorageService {
  private static instance: ImageStorageService;
  private isInitialized: boolean = false;

  private constructor() {}

  public static getInstance(): ImageStorageService {
    if (!ImageStorageService.instance) {
      ImageStorageService.instance = new ImageStorageService();
    }
    return ImageStorageService.instance;
  }

  /**
   * Initialize the image storage service
   */
  public async initialize(): Promise<void> {
    try {
      logger.info('🔄 Initializing Cloudinary image storage service...');
      
      // Test Cloudinary connection
      const isConnected = await testCloudinaryConnection();
      if (!isConnected) {
        throw new Error('Failed to connect to Cloudinary');
      }

      this.isInitialized = true;
      logger.info('✅ Image storage service initialized successfully');
    } catch (error) {
      logger.error('❌ Failed to initialize image storage service:', error);
      throw new Error(`Image storage initialization failed: ${error}`);
    }
  }

  /**
   * Upload a single image to Cloudinary
   */
  public async uploadImage(
    imageBuffer: Buffer,
    options: {
      folder?: string;
      publicId?: string;
      propertyId?: string;
      tags?: string[];
    } = {}
  ): Promise<{
    success: boolean;
    url?: string;
    publicId?: string;
    secureUrl?: string;
    thumbnailUrl?: string;
    mediumUrl?: string;
    largeUrl?: string;
    error?: string;
  }> {
    try {
      if (!this.isInitialized) {
        throw new Error('Image storage service not initialized');
      }

      // Validate image
      const validation = await imageProcessingService.validateAndGetMetadata(imageBuffer);
      if (!validation.isValid) {
        return {
          success: false,
          error: validation.error || 'Image validation failed'
        };
      }

      // Check file size
      if (!imageProcessingService.isImageSizeValid(imageBuffer)) {
        const size = imageProcessingService.formatFileSize(imageProcessingService.getImageSize(imageBuffer));
        const maxSize = imageProcessingService.formatFileSize(config.images.maxSize);
        return {
          success: false,
          error: `Image size (${size}) exceeds maximum allowed size (${maxSize})`
        };
      }

      // Process image for optimal quality
      const processedBuffer = await imageProcessingService.processImage(imageBuffer, {
        quality: config.images.quality,
        format: 'jpeg'
      });

      // Prepare upload options
      const folder = options.folder || 'real-estate/properties';
      const tags = [
        'real-estate',
        ...(options.propertyId ? [`property-${options.propertyId}`] : []),
        ...(options.tags || [])
      ];

      const uploadOptions = {
        ...getUploadOptions(folder),
        ...(options.publicId ? { public_id: options.publicId } : {}),
        tags,
        context: {
          property_id: options.propertyId || '',
          uploaded_at: new Date().toISOString()
        }
      };

      // Upload to Cloudinary
      const result = await new Promise<UploadApiResponse>((resolve, reject) => {
        cloudinary.uploader.upload_stream(
          uploadOptions,
          (error: UploadApiErrorResponse | undefined, result: UploadApiResponse | undefined) => {
            if (error) {
              reject(error);
            } else if (result) {
              resolve(result);
            } else {
              reject(new Error('Upload failed with no result'));
            }
          }
        ).end(processedBuffer);
      });

      // Generate different size URLs
      const baseUrl = result.secure_url;
      const publicId = result.public_id;

      const thumbnailUrl = cloudinary.url(publicId, {
        width: config.images.thumbnailSize.width,
        height: config.images.thumbnailSize.height,
        crop: 'fill',
        quality: 'auto:good',
        fetch_format: 'auto'
      });

      const mediumUrl = cloudinary.url(publicId, {
        width: config.images.mediumSize.width,
        height: config.images.mediumSize.height,
        crop: 'fill',
        quality: 'auto:good',
        fetch_format: 'auto'
      });

      const largeUrl = cloudinary.url(publicId, {
        width: config.images.largeSize.width,
        height: config.images.largeSize.height,
        crop: 'fill',
        quality: 'auto:good',
        fetch_format: 'auto'
      });

      logger.info(`✅ Image uploaded successfully: ${publicId}`);
      
      return {
        success: true,
        url: baseUrl,
        secureUrl: result.secure_url,
        publicId,
        thumbnailUrl,
        mediumUrl,
        largeUrl
      };
    } catch (error) {
      logger.error('❌ Image upload failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown upload error'
      };
    }
  }

  /**
   * Upload multiple images for a property
   */
  public async uploadPropertyImages(
    images: Buffer[],
    propertyId: string
  ): Promise<{
    success: boolean;
    uploadedImages?: Array<{
      url: string;
      publicId: string;
      thumbnailUrl: string;
      mediumUrl: string;
      largeUrl: string;
    }>;
    failedUploads?: Array<{
      index: number;
      error: string;
    }>;
    error?: string;
  }> {
    try {
      if (!this.isInitialized) {
        throw new Error('Image storage service not initialized');
      }

      // Validate number of images
      if (images.length > config.images.maxImages) {
        return {
          success: false,
          error: `Too many images. Maximum allowed: ${config.images.maxImages}`
        };
      }

      if (images.length === 0) {
        return {
          success: false,
          error: 'No images provided'
        };
      }

      logger.info(`🔄 Uploading ${images.length} images for property ${propertyId}...`);

      const uploadPromises = images.map((imageBuffer, index) =>
        this.uploadImage(imageBuffer, {
          folder: `real-estate/properties/${propertyId}`,
          publicId: `${propertyId}_${index + 1}_${Date.now()}`,
          propertyId,
          tags: ['property-image', `property-${propertyId}`]
        })
      );

      const results = await Promise.all(uploadPromises);
      
      const uploadedImages: Array<{
        url: string;
        publicId: string;
        thumbnailUrl: string;
        mediumUrl: string;
        largeUrl: string;
      }> = [];
      
      const failedUploads: Array<{
        index: number;
        error: string;
      }> = [];

      results.forEach((result, index) => {
        if (result.success && result.url && result.publicId && result.thumbnailUrl && result.mediumUrl && result.largeUrl) {
          uploadedImages.push({
            url: result.url,
            publicId: result.publicId,
            thumbnailUrl: result.thumbnailUrl,
            mediumUrl: result.mediumUrl,
            largeUrl: result.largeUrl
          });
        } else {
          failedUploads.push({
            index,
            error: result.error || 'Unknown error'
          });
        }
      });

      const success = uploadedImages.length > 0;
      
      if (success) {
        logger.info(`✅ Successfully uploaded ${uploadedImages.length}/${images.length} images for property ${propertyId}`);
      }

      if (failedUploads.length > 0) {
        logger.warn(`⚠️ Failed to upload ${failedUploads.length}/${images.length} images for property ${propertyId}`);
      }

      return {
        success,
        ...(uploadedImages.length > 0 ? { uploadedImages } : {}),
        ...(failedUploads.length > 0 ? { failedUploads } : {})
      };
    } catch (error) {
      logger.error('❌ Property images upload failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Delete an image from Cloudinary
   */
  public async deleteImage(publicId: string): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      if (!this.isInitialized) {
        throw new Error('Image storage service not initialized');
      }

      const result = await cloudinary.uploader.destroy(publicId, getDestroyOptions());
      
      if (result.result === 'ok') {
        logger.info(`✅ Image deleted successfully: ${publicId}`);
        return { success: true };
      } else {
        logger.warn(`⚠️ Image deletion result: ${result.result} for ${publicId}`);
        return {
          success: false,
          error: `Deletion failed: ${result.result}`
        };
      }
    } catch (error) {
      logger.error('❌ Image deletion failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown deletion error'
      };
    }
  }

  /**
   * Delete multiple images for a property
   */
  public async deletePropertyImages(publicIds: string[]): Promise<{
    success: boolean;
    deletedImages?: string[];
    failedDeletions?: Array<{
      publicId: string;
      error: string;
    }>;
    error?: string;
  }> {
    try {
      if (!this.isInitialized) {
        throw new Error('Image storage service not initialized');
      }

      if (publicIds.length === 0) {
        return { success: true, deletedImages: [] };
      }

      logger.info(`🔄 Deleting ${publicIds.length} images...`);

      const deletePromises = publicIds.map(publicId => this.deleteImage(publicId));
      const results = await Promise.all(deletePromises);

      const deletedImages: string[] = [];
      const failedDeletions: Array<{
        publicId: string;
        error: string;
      }> = [];

      results.forEach((result, index) => {
        const publicId = publicIds[index];
        if (publicId && result.success) {
          deletedImages.push(publicId);
        } else if (publicId) {
          failedDeletions.push({
            publicId,
            error: result.error || 'Unknown error'
          });
        }
      });

      const success = deletedImages.length > 0 || publicIds.length === 0;

      if (deletedImages.length > 0) {
        logger.info(`✅ Successfully deleted ${deletedImages.length}/${publicIds.length} images`);
      }

      if (failedDeletions.length > 0) {
        logger.warn(`⚠️ Failed to delete ${failedDeletions.length}/${publicIds.length} images`);
      }

      return {
        success,
        ...(deletedImages.length > 0 ? { deletedImages } : {}),
        ...(failedDeletions.length > 0 ? { failedDeletions } : {})
      };
    } catch (error) {
      logger.error('❌ Property images deletion failed:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Get optimized image URL with transformations
   */
  public getOptimizedImageUrl(
    publicId: string,
    options: {
      width?: number;
      height?: number;
      quality?: 'auto' | number;
      format?: 'auto' | 'jpg' | 'png' | 'webp';
      crop?: 'fill' | 'fit' | 'scale' | 'crop';
    } = {}
  ): string {
    const {
      width,
      height,
      quality = 'auto:good',
      format = 'auto',
      crop = 'fill'
    } = options;

    return cloudinary.url(publicId, {
      width,
      height,
      crop,
      quality,
      fetch_format: format,
      secure: true
    });
  }

  /**
   * Health check for image storage service
   */
  public async healthCheck(): Promise<{
    status: 'healthy' | 'unhealthy';
    details: {
      initialized: boolean;
      cloudinaryConnected?: boolean;
      error?: string;
    };
  }> {
    try {
      const cloudinaryConnected = await testCloudinaryConnection();
      
      return {
        status: this.isInitialized && cloudinaryConnected ? 'healthy' : 'unhealthy',
        details: {
          initialized: this.isInitialized,
          cloudinaryConnected
        }
      };
    } catch (error) {
      return {
        status: 'unhealthy',
        details: {
          initialized: this.isInitialized,
          error: error instanceof Error ? error.message : 'Unknown error'
        }
      };
    }
  }

  /**
   * Check if service is initialized
   */
  public isServiceInitialized(): boolean {
    return this.isInitialized;
  }
}

// Export singleton instance
export const imageStorageService = ImageStorageService.getInstance();
export default imageStorageService;