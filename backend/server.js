const { app } = require('./app');
const { initializeModel } = require('./services/mockMlService');
const logger = require('./utils/logger');

const PORT = process.env.PORT || 3000;

// Graceful shutdown handling
process.on('SIGTERM', () => {
  logger.info('SIGTERM received, shutting down gracefully');
  process.exit(0);
});

process.on('SIGINT', () => {
  logger.info('SIGINT received, shutting down gracefully');
  process.exit(0);
});

// Initialize the ML model when the server starts
initializeModel()
  .then(() => {
    logger.info('ML model initialized successfully');
    
    // Start the server
    app.listen(PORT, () => {
      logger.info(`Server running on port ${PORT}`);
      logger.info(`Environment: ${process.env.NODE_ENV || 'development'}`);
    });
  })
  .catch((error) => {
    logger.error('Failed to initialize ML model:', error);
    process.exit(1);
  });
