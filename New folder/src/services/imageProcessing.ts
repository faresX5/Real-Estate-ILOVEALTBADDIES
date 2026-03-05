import sharp from 'sharp';
import { config } from '../config';
import { logger } from '../utils/logger';

/**
 * Image Processing Service using Sharp
 * Handles image optimization, resizing, and format conversion
 */
export class ImageProcessingService {
  private static instance: ImageProcessingService;

  private constructor() {}

  public static getInstance(): ImageProcessingService {
    if (!ImageProcessingService.instance) {
      ImageProcessingService.instance = new ImageProcessingService();
    }
    return ImageProcessingService.instance;
  }

  /**
   * Process and optimize image buffer
   */
  public async processImage(
    imageBuffer: Buffer,
    options: {
      width?: number;
      height?: number;
      quality?: number;
      format?: 'jpeg' | 'png' | 'webp';
      fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
    } = {}
  ): Promise<Buffer> {
    try {
      const {
        width,
        height,
        quality = config.images.quality,
        format = 'jpeg',
        fit = 'cover'
      } = options;

      let sharpInstance = sharp(imageBuffer);

      // Resize if dimensions provided
      if (width || height) {
        sharpInstance = sharpInstance.resize(width, height, { fit });
      }

      // Apply format and quality
      switch (format) {
        case 'jpeg':
          sharpInstance = sharpInstance.jpeg({ quality, progressive: true });
          break;
        case 'png':
          sharpInstance = sharpInstance.png({ quality, progressive: true });
          break;
        case 'webp':
          sharpInstance = sharpInstance.webp({ quality });
          break;
      }

      // Apply additional optimizations
      sharpInstance = sharpInstance
        .sharpen() // Enhance image sharpness
        .normalize(); // Normalize image contrast

      const processedBuffer = await sharpInstance.toBuffer();
      
      logger.debug(`✅ Image processed successfully: ${format}, quality: ${quality}`);
      return processedBuffer;
    } catch (error) {
      logger.error('❌ Image processing failed:', error);
      throw new Error(`Image processing failed: ${error}`);
    }
  }

  /**
   * Generate multiple sizes for responsive images
   */
  public async generateResponsiveSizes(
    imageBuffer: Buffer,
    format: 'jpeg' | 'png' | 'webp' = 'jpeg'
  ): Promise<{
    thumbnail: Buffer;
    medium: Buffer;
    large: Buffer;
    original: Buffer;
  }> {
    try {
      const quality = config.images.quality;

      const [thumbnail, medium, large, original] = await Promise.all([
        // Thumbnail
        this.processImage(imageBuffer, {
          width: config.images.thumbnailSize.width,
          height: config.images.thumbnailSize.height,
          quality,
          format,
          fit: 'cover'
        }),
        // Medium
        this.processImage(imageBuffer, {
          width: config.images.mediumSize.width,
          height: config.images.mediumSize.height,
          quality,
          format,
          fit: 'cover'
        }),
        // Large
        this.processImage(imageBuffer, {
          width: config.images.largeSize.width,
          height: config.images.largeSize.height,
          quality,
          format,
          fit: 'cover'
        }),
        // Original (optimized)
        this.processImage(imageBuffer, {
          quality,
          format
        })
      ]);

      logger.debug('✅ Generated responsive image sizes successfully');
      return { thumbnail, medium, large, original };
    } catch (error) {
      logger.error('❌ Failed to generate responsive sizes:', error);
      throw new Error(`Failed to generate responsive sizes: ${error}`);
    }
  }

  /**
   * Validate image buffer and get metadata
   */
  public async validateAndGetMetadata(imageBuffer: Buffer): Promise<{
    isValid: boolean;
    metadata?: sharp.Metadata;
    error?: string;
  }> {
    try {
      const metadata = await sharp(imageBuffer).metadata();
      
      // Validate image format
      if (!metadata.format || !['jpeg', 'png', 'webp'].includes(metadata.format)) {
        return {
          isValid: false,
          error: `Unsupported image format: ${metadata.format}. Supported formats: JPEG, PNG, WebP`
        };
      }

      // Validate image size
      if (!metadata.width || !metadata.height) {
        return {
          isValid: false,
          error: 'Invalid image dimensions'
        };
      }

      // Check minimum dimensions
      if (metadata.width < 100 || metadata.height < 100) {
        return {
          isValid: false,
          error: 'Image dimensions too small (minimum 100x100 pixels)'
        };
      }

      // Check maximum dimensions (prevent extremely large images)
      if (metadata.width > 5000 || metadata.height > 5000) {
        return {
          isValid: false,
          error: 'Image dimensions too large (maximum 5000x5000 pixels)'
        };
      }

      logger.debug(`✅ Image validation successful: ${metadata.width}x${metadata.height}, format: ${metadata.format}`);
      return {
        isValid: true,
        metadata
      };
    } catch (error) {
      logger.error('❌ Image validation failed:', error);
      return {
        isValid: false,
        error: `Image validation failed: ${error}`
      };
    }
  }

  /**
   * Convert image to WebP format for better compression
   */
  public async convertToWebP(
    imageBuffer: Buffer,
    quality: number = config.images.quality
  ): Promise<Buffer> {
    try {
      const webpBuffer = await sharp(imageBuffer)
        .webp({ quality, effort: 6 })
        .toBuffer();

      logger.debug('✅ Image converted to WebP successfully');
      return webpBuffer;
    } catch (error) {
      logger.error('❌ WebP conversion failed:', error);
      throw new Error(`WebP conversion failed: ${error}`);
    }
  }

  /**
   * Extract dominant colors from image
   */
  public async extractDominantColors(imageBuffer: Buffer): Promise<string[]> {
    try {
      const { data, info } = await sharp(imageBuffer)
        .resize(50, 50) // Small size for color analysis
        .raw()
        .toBuffer({ resolveWithObject: true });

      // Simple color extraction (this is a basic implementation)
      // In production, you might want to use a more sophisticated color analysis library
      const colors: string[] = [];
      
      // This is a simplified approach - you could enhance this with proper color clustering
      const r = data[0];
      const g = data[1];
      const b = data[2];
      
      colors.push(`rgb(${r}, ${g}, ${b})`);
      
      logger.debug('✅ Dominant colors extracted successfully');
      return colors;
    } catch (error) {
      logger.error('❌ Color extraction failed:', error);
      return []; // Return empty array on failure
    }
  }

  /**
   * Get image file size in bytes
   */
  public getImageSize(imageBuffer: Buffer): number {
    return imageBuffer.length;
  }

  /**
   * Check if image size is within limits
   */
  public isImageSizeValid(imageBuffer: Buffer): boolean {
    const size = this.getImageSize(imageBuffer);
    return size <= config.images.maxSize;
  }

  /**
   * Get human-readable file size
   */
  public formatFileSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }
}

// Export singleton instance
export const imageProcessingService = ImageProcessingService.getInstance();
export default imageProcessingService;