import app from './app';
import connectDB from './config/database';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const PORT = process.env.PORT || 5000;

// Connect to database
connectDB()
  .then(() => {
    // Start server
    app.listen(PORT, () => {
      console.log(`
╔═══════════════════════════════════════════════╗
║                                               ║
║       🚀 API Express Backend Server 🚀        ║
║                                               ║
║  Status: ✅ Running                           ║
║  Port: ${PORT}                                  ║
║  Environment: ${process.env.NODE_ENV || 'development'}           ║
║  Database: ✅ Connected                       ║
║                                               ║
║  API Endpoints:                               ║
║  - http://localhost:${PORT}/                  ║
║  - http://localhost:${PORT}/api/health        ║
║                                               ║
╚═══════════════════════════════════════════════╝
      `);
    });
  })
  .catch((error) => {
    console.error('❌ Failed to start server:', error);
    process.exit(1);
  });

// Handle unhandled promise rejections
process.on('unhandledRejection', (err: Error) => {
  console.error('❌ Unhandled Promise Rejection:', err);
  process.exit(1);
});

// Handle uncaught exceptions
process.on('uncaughtException', (err: Error) => {
  console.error('❌ Uncaught Exception:', err);
  process.exit(1);
});

