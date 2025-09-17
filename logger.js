// Simple logging utility
const config = require('./config');

class Logger {
  static log(message, level = 'INFO') {
    if (!config.logging.enabled) return;
    
    const timestamp = new Date().toISOString();
    console.log(`[${timestamp}] [${level}] ${message}`);
  }
  
  static info(message) {
    this.log(message, 'INFO');
  }
  
  static error(message) {
    this.log(message, 'ERROR');
  }
  
  static debug(message) {
    if (config.logging.verbose) {
      this.log(message, 'DEBUG');
    }
  }
  
  static connection(clientIP, targetHost, targetPort, status = 'CONNECTED') {
    this.log(`${status}: ${clientIP} -> ${targetHost}:${targetPort}`, 'CONNECTION');
  }
}

module.exports = Logger;