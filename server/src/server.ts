import app from "./app.js";

import { env } from "./config/env.js";
import { connectDB, disconnectDB } from "./database/database.js";

import type { Server } from "node:http";

let server: Server | undefined;

let isShuttingDown = false;

// Start backend server
const startServer = async (): Promise<void> => {
  try {
    // Connect MongoDB first
    await connectDB();

    // Start Express server
    server = app.listen(env.PORT, () => {
      console.log("------------------------------------");
      console.log("🚀 CuraNova Backend Started");
      console.log(`🌐 Server: http://localhost:${env.PORT}`);
      console.log(`💚 Health: http://localhost:${env.PORT}/api/v1/health`);
      console.log(`📦 Environment: ${env.NODE_ENV}`);
      console.log("------------------------------------");
    });

    server.on("error", (error) => {
      console.error("❌ HTTP Server Error:", error);
      process.exitCode = 1;
    });
  } catch (error) {
    console.error("❌ Failed to start CuraNova Backend:", error);

    await disconnectDB().catch(console.error);

    process.exitCode = 1;
  }
};

// Graceful shutdown
const shutdown = async (signal: string): Promise<void> => {
  if (isShuttingDown) return;

  isShuttingDown = true;

  console.log(`\n${signal} received. Shutting down server...`);

  try {
    if (server) {
      await new Promise<void>((resolve, reject) => {
        server!.close((error) => {
          if (error) {
            reject(error);
          } else {
            resolve();
          }
        });
      });
    }

    await disconnectDB();

    console.log("✅ CuraNova Backend stopped successfully");
  } catch (error) {
    console.error("❌ Error during shutdown:", error);
    process.exitCode = 1;
  } finally {
    process.exit();
  }
};

// Process signals
process.on("SIGINT", () => {
  void shutdown("SIGINT");
});

process.on("SIGTERM", () => {
  void shutdown("SIGTERM");
});

// Handle unexpected errors
process.on("unhandledRejection", (reason) => {
  console.error("Unhandled Promise Rejection:", reason);
  void shutdown("unhandledRejection");
});

process.on("uncaughtException", (error) => {
  console.error("Uncaught Exception:", error);
  void shutdown("uncaughtException");
});

// Initialize application
void startServer();
