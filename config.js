// Configuration module for SOCKS5 proxy server
module.exports = {
  // Server configuration
  port: process.env.PROXY_PORT || 1080,
  
  // Authentication credentials
  auth: {
    username: process.env.PROXY_USERNAME || 'admin',
    password: process.env.PROXY_PASSWORD || 'password123'
  },
  
  // Logging configuration
  logging: {
    enabled: true,
    verbose: process.env.VERBOSE === 'true'
  }
};