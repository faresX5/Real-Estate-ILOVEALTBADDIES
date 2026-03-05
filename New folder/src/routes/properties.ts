import express from 'express';
import { propertyService } from '../services/propertyService';
import { logger } from '../utils/logger';
import { ApiResponse, PaginatedResponse } from '../types';

const router = express.Router();

/**
 * GET /api/properties
 * Get all properties with optional filters
 */
router.get('/', async (req, res) => {
  try {
    logger.info('📋 GET /api/properties - Fetching all properties', { query: req.query });

    const filters: any = {};
    
    if (req.query.listingType) filters.listingType = req.query.listingType;
    if (req.query.propertyType) filters.propertyType = req.query.propertyType;
    if (req.query.status) filters.status = req.query.status;
    if (req.query.furnished === 'true') filters.furnished = true;
    if (req.query.furnished === 'false') filters.furnished = false;
    if (req.query.city || req.query.area) {
      filters.location = {};
      if (req.query.city) filters.location.city = req.query.city;
      if (req.query.area) filters.location.area = req.query.area;
    }

    const properties = await propertyService.getAllProperties(Object.keys(filters).length > 0 ? filters : undefined);

    const response: ApiResponse = {
      success: true,
      data: properties,
      message: `Retrieved ${properties.length} properties`,
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error fetching properties:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * GET /api/properties/:id
 * Get a single property by ID
 */
router.get('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    logger.info(`🔍 GET /api/properties/${id} - Fetching property by ID`);

    const property = await propertyService.getPropertyById(id);

    if (!property) {
      const response: ApiResponse = {
        success: false,
        error: 'Property not found',
        timestamp: new Date().toISOString()
      };
      return res.status(404).json(response);
    }

    const response: ApiResponse = {
      success: true,
      data: property,
      message: 'Property retrieved successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error fetching property:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

/**
 * POST /api/properties
 * Create a new property
 */
router.post('/', async (req, res) => {
  try {
    logger.info('🏗️ POST /api/properties - Creating new property', { body: req.body });

    const property = await propertyService.createProperty(req.body);

    const response: ApiResponse = {
      success: true,
      data: property,
      message: 'Property created successfully',
      timestamp: new Date().toISOString()
    };

    res.status(201).json(response);
  } catch (error) {
    logger.error('❌ Error creating property:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(400).json(response);
  }
});

/**
 * PUT /api/properties/:id
 * Update an existing property
 */
router.put('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    logger.info(`🔄 PUT /api/properties/${id} - Updating property`, { body: req.body });

    const property = await propertyService.updateProperty(id, req.body);

    const response: ApiResponse = {
      success: true,
      data: property,
      message: 'Property updated successfully',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error updating property:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(400).json(response);
  }
});

/**
 * DELETE /api/properties/:id
 * Delete a property (soft delete)
 */
router.delete('/:id', async (req, res) => {
  try {
    const { id } = req.params;
    logger.info(`🗑️ DELETE /api/properties/${id} - Deleting property`);

    const success = await propertyService.deleteProperty(id);

    const response: ApiResponse = {
      success,
      message: success ? 'Property deleted successfully' : 'Failed to delete property',
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error deleting property:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(400).json(response);
  }
});

/**
 * POST /api/properties/search
 * Search properties with advanced criteria
 */
router.post('/search', async (req, res) => {
  try {
    logger.info('🔍 POST /api/properties/search - Searching properties', { body: req.body });

    const properties = await propertyService.searchProperties(req.body);

    const response: ApiResponse = {
      success: true,
      data: properties,
      message: `Found ${properties.length} properties matching criteria`,
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error searching properties:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(400).json(response);
  }
});

/**
 * POST /api/properties/smart-search
 * Smart property search with AI enhancement
 */
router.post('/smart-search', async (req, res) => {
  try {
    logger.info('🧠 POST /api/properties/smart-search - Smart AI search', { body: req.body });

    const { searchCriteria, userCriteria } = req.body;

    if (!searchCriteria) {
      const response: ApiResponse = {
        success: false,
        error: 'Search criteria is required',
        timestamp: new Date().toISOString()
      };
      return res.status(400).json(response);
    }

    const suggestions = await propertyService.smartPropertySearch(searchCriteria, userCriteria);

    const response: ApiResponse = {
      success: true,
      data: suggestions,
      message: `Found ${suggestions.length} smart suggestions`,
      timestamp: new Date().toISOString()
    };

    res.json(response);
  } catch (error) {
    logger.error('❌ Error in smart search:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(400).json(response);
  }
});

/**
 * POST /api/properties/:id/images
 * Upload images for a property
 */
router.post('/:id/images', async (req, res) => {
  try {
    const { id } = req.params;
    logger.info(`📸 POST /api/properties/${id}/images - Uploading property images`);

    // Note: This would typically use multer middleware for file uploads
    // For now, we'll return a placeholder response
    const response: ApiResponse = {
      success: false,
      error: 'Image upload endpoint requires multer middleware implementation',
      timestamp: new Date().toISOString()
    };

    res.status(501).json(response);
  } catch (error) {
    logger.error('❌ Error uploading property images:', error);
    const response: ApiResponse = {
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString()
    };
    res.status(500).json(response);
  }
});

export default router;