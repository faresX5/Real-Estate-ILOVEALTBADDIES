import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import path from 'path';
import { logger } from './utils/logger';
import { errorHandler } from './middleware/errorHandler';
import { systemIntegration } from './services/systemIntegration';
import { adminService } from './services/adminService';

// Import route modules
import imageRoutes from './routes/images';
import propertyRoutes from './routes/properties';
import aiRoutes from './routes/ai';
import bookingRoutes from './routes/bookings';
import analyticsRoutes from './routes/analytics';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';

// Load environment variables
dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Security middleware
app.use(helmet());
app.use(cors());

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Serve static files from public directory
app.use(express.static(path.join(__dirname, '../public')));

// Health check endpoint with comprehensive system status
app.get('/health', async (req, res) => {
  try {
    const systemHealth = await systemIntegration.getSystemHealth();
    
    const statusCode = systemHealth.status === 'healthy' ? 200 : 
                      systemHealth.status === 'degraded' ? 200 : 503;
    
    res.status(statusCode).json({
      status: systemHealth.status === 'healthy' ? 'OK' : 
              systemHealth.status === 'degraded' ? 'Degraded' : 'Service Unavailable',
      timestamp: systemHealth.timestamp,
      service: 'Real Estate Backend',
      uptime: `${Math.floor(systemHealth.uptime)}s`,
      services: systemHealth.services,
      initialized: systemIntegration.isInitialized()
    });
  } catch (error) {
    logger.error('Health check failed:', error);
    res.status(503).json({
      status: 'Service Unavailable',
      timestamp: new Date().toISOString(),
      service: 'Real Estate Backend',
      error: 'Health check failed'
    });
  }
});

// API routes
app.use('/api/auth', authRoutes);
app.use('/api/images', imageRoutes);
app.use('/api/properties', propertyRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/admin', adminRoutes);

// Admin page route
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// Root endpoint
app.get('/', async (req, res) => {
  try {
    const systemHealth = await systemIntegration.getSystemHealth();
    const serviceStatuses = systemIntegration.getServiceStatus();
    
    res.json({
      message: 'مرحباً بك في باكند موقع العقارات',
      version: '1.0.0',
      services: [
        'إدارة العقارات',
        'الذكاء الاصطناعي', 
        'الحجز والواتساب',
        'الإحصائيات'
      ],
      systemStatus: systemHealth.status,
      initialized: systemIntegration.isInitialized(),
      serviceStatuses: serviceStatuses.map(service => ({
        name: service.name,
        status: service.status === 'initialized' ? 'متصل' : 
                service.status === 'failed' ? 'فشل' : 'في الانتظار'
      }))
    });
  } catch (error) {
    logger.error('Error in root endpoint:', error);
    res.status(500).json({
      message: 'مرحباً بك في باكند موقع العقارات',
      version: '1.0.0',
      error: 'خطأ في الحصول على حالة النظام'
    });
  }
});

// Error handling middleware (should be last)
app.use(errorHandler);

// Initialize all services, then start server
const startServer = async () => {
  try {
    logger.info('🔄 Starting Real Estate Backend...');
    
    // Initialize all services using system integration
    await systemIntegration.initializeSystem();
    
    // Start server
    const server = app.listen(PORT, () => {
      logger.info(`🚀 Server running on port ${PORT}`);
      logger.info(`📊 Environment: ${process.env.NODE_ENV || 'development'}`);
      logger.info(`🏠 Real Estate Backend - All Services Initialized`);
      logger.info(`📋 Available APIs:`);
      logger.info(`   - GET  /health - Health check`);
      logger.info(`   - POST /api/auth/register - User registration`);
      logger.info(`   - POST /api/auth/login - User login`);
      logger.info(`   - GET  /api/properties - Get all properties`);
      logger.info(`   - POST /api/properties - Create property`);
      logger.info(`   - GET  /api/properties/:id - Get property by ID`);
      logger.info(`   - PUT  /api/properties/:id - Update property`);
      logger.info(`   - DELETE /api/properties/:id - Delete property`);
      logger.info(`   - POST /api/properties/search - Search properties`);
      logger.info(`   - POST /api/properties/smart-search - Smart AI search`);
      logger.info(`   - POST /api/ai/suggestions - Get AI suggestions`);
      logger.info(`   - POST /api/ai/analyze-preferences - Analyze user preferences`);
      logger.info(`   - POST /api/bookings - Create booking`);
      logger.info(`   - GET  /api/bookings/:id - Get booking by ID`);
      logger.info(`   - GET  /api/analytics/properties - Property statistics`);
      logger.info(`   - GET  /api/analytics/report - Generate report`);
      logger.info(`✅ Real Estate Backend is ready to serve requests!`);
    });

    return server;
  } catch (error) {
    logger.error('❌ Failed to start server:', error);
    process.exit(1);
  }
};

// Handle graceful shutdown
process.on('SIGTERM', async () => {
  logger.info('🔄 Received SIGTERM, shutting down gracefully...');
  try {
    await systemIntegration.shutdown();
    logger.info('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

process.on('SIGINT', async () => {
  logger.info('🔄 Received SIGINT, shutting down gracefully...');
  try {
    await systemIntegration.shutdown();
    logger.info('✅ Graceful shutdown completed');
    process.exit(0);
  } catch (error) {
    logger.error('❌ Error during shutdown:', error);
    process.exit(1);
  }
});

// Start the server
startServer();

export default app;