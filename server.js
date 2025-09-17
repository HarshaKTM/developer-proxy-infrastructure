#!/usr/bin/env node

// SOCKS5 Proxy Server
const net = require('net');
const SOCKS5Handler = require('./socks5');
const Logger = require('./logger');
const config = require('./config');

class SOCKS5ProxyServer {
  constructor() {
    this.server = null;
    this.connections = new Set();
  }
  
  start() {
    this.server = net.createServer((clientSocket) => {
      const handler = new SOCKS5Handler(clientSocket);
      this.connections.add(handler);
      
      clientSocket.on('close', () => {
        this.connections.delete(handler);
      });
    });
    
    this.server.on('error', (error) => {
      Logger.error(`Server error: ${error.message}`);
      process.exit(1);
    });
    
    this.server.listen(config.port, () => {
      Logger.info(`SOCKS5 Proxy Server listening on port ${config.port}`);
      Logger.info(`Authentication: ${config.auth.username}:${config.auth.password}`);
      Logger.info('Server ready to accept connections');
    });
    
    // Graceful shutdown
    process.on('SIGINT', () => {
      Logger.info('Shutting down server...');
      this.stop();
    });
    
    process.on('SIGTERM', () => {
      Logger.info('Shutting down server...');
      this.stop();
    });
  }
  
  stop() {
    if (this.server) {
      this.server.close(() => {
        Logger.info('Server stopped');
        process.exit(0);
      });
      
      // Close all active connections
      this.connections.forEach(handler => {
        handler.cleanup();
      });
    }
  }
}

// Start the server if this file is run directly
if (require.main === module) {
  const proxyServer = new SOCKS5ProxyServer();
  proxyServer.start();
}

module.exports = SOCKS5ProxyServer;