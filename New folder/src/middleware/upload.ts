import multer from 'multer';
import { Request, Response, NextFunction } from 'express';
import { config } from '../config';
import { logger } from '../utils/logger';

/**
 * Multer configuration for handling image uploads
 * Uses memory storage to process images before uploading to Cloudinary
 */

// Memory storage configuration
const storage = multer.memoryStorage();

// File filter to accept only images
const fileFilter = (req: Request, file: Express.Multer.File, cb: multer.FileFilterCallback) => {
  // Check if file is an image
  if (file.mimetype.startsWith('image/')) {
    // Check if it's an allowed image type
    if (config.images.allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error(`Unsupported image format: ${file.mimetype}. Allowed formats: ${config.images.allowedTypes.join(', ')}`));
    }
  } else {
    cb(new Error('Only image files are allowed'));
  }
};

// Multer configuration
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: config.images.maxSize, // 5MB limit
    files: config.images.maxImages // Maximum number of files
  }
});

/**
 * Middleware for single image upload
 */
export const uploadSingleImage = upload.single('image');

/**
 * Middleware for multiple image uploads (for properties)
 */
export const uploadMultipleImages = upload.array('images', config.images.maxImages);

/**
 * Error handling middleware for multer errors
 */
export const handleUploadError = (error: any, req: Request, res: Response, next: NextFunction): void => {
  if (error instanceof multer.MulterError) {
    logger.error('Multer upload error:', error);
    
    switch (error.code) {
      case 'LIMIT_FILE_SIZE':
        res.status(400).json({
          success: false,
          error: `File too large. Maximum size allowed: ${Math.round(config.images.maxSize / 1024 / 1024)}MB`
        });
        return;
      
      case 'LIMIT_FILE_COUNT':
        res.status(400).json({
          success: false,
          error: `Too many files. Maximum allowed: ${config.images.maxImages}`
        });
        return;
      
      case 'LIMIT_UNEXPECTED_FILE':
        res.status(400).json({
          success: false,
          error: 'Unexpected field name for file upload'
        });
        return;
      
      default:
        res.status(400).json({
          success: false,
          error: `Upload error: ${error.message}`
        });
        return;
    }
  } else if (error) {
    logger.error('Upload error:', error);
    res.status(400).json({
      success: false,
      error: error.message || 'File upload failed'
    });
    return;
  }
  
  next();
};

/**
 * Middleware to validate uploaded files
 */
export const validateUploadedFiles = (req: Request, res: Response, next: NextFunction): void => {
  try {
    // Check if files were uploaded
    const files = req.files as Express.Multer.File[] | undefined;
    const file = req.file as Express.Multer.File | undefined;
    
    if (!files && !file) {
      res.status(400).json({
        success: false,
        error: 'No files uploaded'
      });
      return;
    }
    
    const filesToValidate = files || (file ? [file] : []);
    
    // Validate each file
    for (const uploadedFile of filesToValidate) {
      // Check file size
      if (uploadedFile.size > config.images.maxSize) {
        res.status(400).json({
          success: false,
          error: `File "${uploadedFile.originalname}" is too large. Maximum size: ${Math.round(config.images.maxSize / 1024 / 1024)}MB`
        });
        return;
      }
      
      // Check file type
      if (!config.images.allowedTypes.includes(uploadedFile.mimetype)) {
        res.status(400).json({
          success: false,
          error: `File "${uploadedFile.originalname}" has unsupported format. Allowed formats: ${config.images.allowedTypes.join(', ')}`
        });
        return;
      }
      
      // Check if file buffer exists
      if (!uploadedFile.buffer) {
        res.status(400).json({
          success: false,
          error: `File "${uploadedFile.originalname}" is corrupted or empty`
        });
        return;
      }
    }
    
    logger.debug(`✅ Validated ${filesToValidate.length} uploaded file(s)`);
    next();
  } catch (error) {
    logger.error('File validation error:', error);
    res.status(500).json({
      success: false,
      error: 'File validation failed'
    });
  }
};

/**
 * Utility function to get file info
 */
export const getFileInfo = (file: Express.Multer.File) => ({
  originalName: file.originalname,
  mimeType: file.mimetype,
  size: file.size,
  sizeFormatted: formatFileSize(file.size)
});

/**
 * Format file size in human readable format
 */
const formatFileSize = (bytes: number): string => {
  if (bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default {
  uploadSingleImage,
  uploadMultipleImages,
  handleUploadError,
  validateUploadedFiles,
  getFileInfo
};