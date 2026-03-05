import { Router, Request, Response } from 'express';
import { imageStorageService } from '../services/imageStorage';
import { uploadMultipleImages, handleUploadError, validateUploadedFiles } from '../middleware/upload';
import { logger } from '../utils/logger';

const router = Router();

/**
 * POST /api/images/upload
 * Upload multiple images for testing
 */
router.post('/upload', 
  uploadMultipleImages,
  handleUploadError,
  validateUploadedFiles,
  async (req: Request, res: Response) => {
    try {
      const files = req.files as Express.Multer.File[];
      
      if (!files || files.length === 0) {
        return res.status(400).json({
          success: false,
          error: 'No images provided'
        });
      }

      logger.info(`🔄 Processing ${files.length} image(s) for upload...`);

      // Convert files to buffers
      const imageBuffers = files.map(file => file.buffer);
      
      // Upload images (using a test property ID)
      const testPropertyId = `test-${Date.now()}`;
      const result = await imageStorageService.uploadPropertyImages(imageBuffers, testPropertyId);

      if (result.success) {
        logger.info(`✅ Successfully uploaded ${result.uploadedImages?.length || 0} images`);
        
        return res.status(200).json({
          success: true,
          message: `Successfully uploaded ${result.uploadedImages?.length || 0} images`,
          data: {
            propertyId: testPropertyId,
            uploadedImages: result.uploadedImages,
            failedUploads: result.failedUploads
          }
        });
      } else {
        logger.error('❌ Image upload failed:', result.error);
        
        return res.status(400).json({
          success: false,
          error: result.error || 'Image upload failed',
          failedUploads: result.failedUploads
        });
      }
    } catch (error) {
      logger.error('❌ Image upload endpoint error:', error);
      
      return res.status(500).json({
        success: false,
        error: 'Internal server error during image upload'
      });
    }
  }
);

/**
 * DELETE /api/images/:publicId
 * Delete an image by public ID
 */
router.delete('/:publicId', async (req: Request, res: Response) => {
  try {
    const { publicId } = req.params;
    
    if (!publicId) {
      return res.status(400).json({
        success: false,
        error: 'Public ID is required'
      });
    }

    // Decode the public ID (it might be URL encoded)
    const decodedPublicId = decodeURIComponent(publicId);
    
    logger.info(`🔄 Deleting image: ${decodedPublicId}`);

    const result = await imageStorageService.deleteImage(decodedPublicId);

    if (result.success) {
      logger.info(`✅ Successfully deleted image: ${decodedPublicId}`);
      
      return res.status(200).json({
        success: true,
        message: 'Image deleted successfully',
        publicId: decodedPublicId
      });
    } else {
      logger.error(`❌ Failed to delete image: ${decodedPublicId}`, result.error);
      
      return res.status(400).json({
        success: false,
        error: result.error || 'Image deletion failed'
      });
    }
  } catch (error) {
    logger.error('❌ Image deletion endpoint error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Internal server error during image deletion'
    });
  }
});

/**
 * GET /api/images/health
 * Check image storage service health
 */
router.get('/health', async (req: Request, res: Response) => {
  try {
    const healthCheck = await imageStorageService.healthCheck();
    
    return res.status(healthCheck.status === 'healthy' ? 200 : 503).json({
      success: healthCheck.status === 'healthy',
      status: healthCheck.status,
      details: healthCheck.details,
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    logger.error('❌ Image service health check error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Health check failed'
    });
  }
});

/**
 * GET /api/images/optimize/:publicId
 * Get optimized image URL with custom parameters
 */
router.get('/optimize/:publicId', (req: Request, res: Response) => {
  try {
    const { publicId } = req.params;
    const { width, height, quality, format, crop } = req.query;
    
    if (!publicId) {
      return res.status(400).json({
        success: false,
        error: 'Public ID is required'
      });
    }

    const decodedPublicId = decodeURIComponent(publicId);
    
    const optimizedUrl = imageStorageService.getOptimizedImageUrl(decodedPublicId, {
      ...(width ? { width: parseInt(width as string) } : {}),
      ...(height ? { height: parseInt(height as string) } : {}),
      ...(quality ? { quality: quality === 'auto' ? 'auto' : parseInt(quality as string) } : {}),
      ...(format ? { format: format as 'auto' | 'jpg' | 'png' | 'webp' } : {}),
      ...(crop ? { crop: crop as 'fill' | 'fit' | 'scale' | 'crop' } : {})
    });

    return res.status(200).json({
      success: true,
      publicId: decodedPublicId,
      optimizedUrl,
      parameters: {
        width: width || 'auto',
        height: height || 'auto',
        quality: quality || 'auto',
        format: format || 'auto',
        crop: crop || 'fill'
      }
    });
  } catch (error) {
    logger.error('❌ Image optimization endpoint error:', error);
    
    return res.status(500).json({
      success: false,
      error: 'Failed to generate optimized image URL'
    });
  }
});

export default router;