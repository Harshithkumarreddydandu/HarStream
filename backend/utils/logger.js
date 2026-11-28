import winston from "winston";
import { CloudWatchLogs } from "@aws-sdk/client-cloudwatch-logs";

// Create Winston logger
const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || "info",
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: "harstream-backend" },
  transports: [
    // Console transport for development
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),
    // File transport for error logs
    new winston.transports.File({ 
      filename: "logs/error.log", 
      level: "error" 
    }),
    // File transport for all logs
    new winston.transports.File({ 
      filename: "logs/combined.log" 
    })
  ]
});

// CloudWatch Logs transport (for production)
if (process.env.NODE_ENV === "production" && process.env.AWS_REGION) {
  const cloudWatchLogs = new CloudWatchLogs({
    region: process.env.AWS_REGION,
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID,
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY
    }
  });

  // Add CloudWatch transport if configured
  // Note: For full CloudWatch integration, you'd use winston-cloudwatch
  // This is a simplified version
}

// Custom logging methods for different contexts
const logApiRequest = (req, res, next) => {
  const start = Date.now();
  
  res.on("finish", () => {
    const duration = Date.now() - start;
    logger.info("HTTP Request", {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      userAgent: req.get("user-agent"),
      ip: req.ip
    });
  });
  
  next();
};

const logError = (error, context = {}) => {
  logger.error("Application Error", {
    message: error.message,
    stack: error.stack,
    ...context
  });
};

const logVideoTranscode = (movieId, status, progress, error = null) => {
  logger.info("Video Transcode", {
    movieId,
    status,
    progress,
    error: error ? error.message : null,
    timestamp: new Date().toISOString()
  });
};

const logUserActivity = (userId, action, details = {}) => {
  logger.info("User Activity", {
    userId,
    action,
    details,
    timestamp: new Date().toISOString()
  });
};

const logAnalyticsEvent = (event) => {
  logger.info("Analytics Event", {
    eventType: event.eventType,
    userId: event.userId,
    movieId: event.movieId,
    metadata: event
  });
};

// Performance monitoring
const logPerformance = (operation, duration, metadata = {}) => {
  logger.info("Performance Metric", {
    operation,
    duration: `${duration}ms`,
    ...metadata
  });
};

export {
  logger,
  logApiRequest,
  logError,
  logVideoTranscode,
  logUserActivity,
  logAnalyticsEvent,
  logPerformance
};
