// SOCKS5 Protocol Implementation
const net = require('net');
const Logger = require('./logger');
const config = require('./config');

// SOCKS5 Constants
const SOCKS_VERSION = 0x05;
const AUTH_METHODS = {
  NO_AUTH: 0x00,
  USERNAME_PASSWORD: 0x02,
  NO_ACCEPTABLE: 0xFF
};
const COMMANDS = {
  CONNECT: 0x01
};
const ADDRESS_TYPES = {
  IPV4: 0x01,
  DOMAIN: 0x03,
  IPV6: 0x04
};
const REPLY_CODES = {
  SUCCESS: 0x00,
  GENERAL_FAILURE: 0x01,
  CONNECTION_NOT_ALLOWED: 0x02,
  NETWORK_UNREACHABLE: 0x03,
  HOST_UNREACHABLE: 0x04,
  CONNECTION_REFUSED: 0x05,
  TTL_EXPIRED: 0x06,
  COMMAND_NOT_SUPPORTED: 0x07,
  ADDRESS_TYPE_NOT_SUPPORTED: 0x08
};

class SOCKS5Handler {
  constructor(clientSocket) {
    this.clientSocket = clientSocket;
    this.targetSocket = null;
    this.clientIP = clientSocket.remoteAddress;
    this.state = 'INIT';
    
    Logger.debug(`New client connection from ${this.clientIP}`);
    
    // Set up client socket handlers
    this.clientSocket.on('data', this.handleClientData.bind(this));
    this.clientSocket.on('close', this.cleanup.bind(this));
    this.clientSocket.on('error', this.handleError.bind(this));
  }
  
  handleClientData(data) {
    try {
      switch (this.state) {
        case 'INIT':
          this.handleAuthNegotiation(data);
          break;
        case 'AUTH':
          this.handleAuthentication(data);
          break;
        case 'REQUEST':
          this.handleConnectionRequest(data);
          break;
        default:
          Logger.error(`Unknown state: ${this.state}`);
      }
    } catch (error) {
      Logger.error(`Error handling client data: ${error.message}`);
      this.cleanup();
    }
  }
  
  handleAuthNegotiation(data) {
    if (data.length < 3 || data[0] !== SOCKS_VERSION) {
      Logger.error('Invalid SOCKS5 handshake');
      this.clientSocket.end();
      return;
    }
    
    const methodCount = data[1];
    const methods = Array.from(data.slice(2, 2 + methodCount));
    
    Logger.debug(`Client supports auth methods: ${methods.join(', ')}`);
    
    // We require username/password authentication
    if (methods.includes(AUTH_METHODS.USERNAME_PASSWORD)) {
      const response = Buffer.from([SOCKS_VERSION, AUTH_METHODS.USERNAME_PASSWORD]);
      this.clientSocket.write(response);
      this.state = 'AUTH';
      Logger.debug('Requesting username/password authentication');
    } else {
      const response = Buffer.from([SOCKS_VERSION, AUTH_METHODS.NO_ACCEPTABLE]);
      this.clientSocket.write(response);
      this.clientSocket.end();
      Logger.error('No acceptable authentication method');
    }
  }
  
  handleAuthentication(data) {
    if (data.length < 3 || data[0] !== 0x01) {
      Logger.error('Invalid authentication request');
      this.clientSocket.end();
      return;
    }
    
    const usernameLength = data[1];
    const username = data.slice(2, 2 + usernameLength).toString();
    const passwordLength = data[2 + usernameLength];
    const password = data.slice(3 + usernameLength, 3 + usernameLength + passwordLength).toString();
    
    Logger.debug(`Authentication attempt: ${username}`);
    
    if (username === config.auth.username && password === config.auth.password) {
      const response = Buffer.from([0x01, 0x00]); // Success
      this.clientSocket.write(response);
      this.state = 'REQUEST';
      Logger.debug('Authentication successful');
    } else {
      const response = Buffer.from([0x01, 0x01]); // Failure
      this.clientSocket.write(response);
      this.clientSocket.end();
      Logger.error('Authentication failed');
    }
  }
  
  handleConnectionRequest(data) {
    if (data.length < 10 || data[0] !== SOCKS_VERSION) {
      Logger.error('Invalid connection request');
      this.sendReply(REPLY_CODES.GENERAL_FAILURE);
      return;
    }
    
    const command = data[1];
    const addressType = data[3];
    
    if (command !== COMMANDS.CONNECT) {
      Logger.error(`Unsupported command: ${command}`);
      this.sendReply(REPLY_CODES.COMMAND_NOT_SUPPORTED);
      return;
    }
    
    let targetHost, targetPort, addressEnd;
    
    try {
      switch (addressType) {
        case ADDRESS_TYPES.IPV4:
          targetHost = `${data[4]}.${data[5]}.${data[6]}.${data[7]}`;
          targetPort = data.readUInt16BE(8);
          addressEnd = 10;
          break;
          
        case ADDRESS_TYPES.DOMAIN:
          const domainLength = data[4];
          targetHost = data.slice(5, 5 + domainLength).toString();
          targetPort = data.readUInt16BE(5 + domainLength);
          addressEnd = 7 + domainLength;
          break;
          
        case ADDRESS_TYPES.IPV6:
          Logger.error('IPv6 not supported');
          this.sendReply(REPLY_CODES.ADDRESS_TYPE_NOT_SUPPORTED);
          return;
          
        default:
          Logger.error(`Unsupported address type: ${addressType}`);
          this.sendReply(REPLY_CODES.ADDRESS_TYPE_NOT_SUPPORTED);
          return;
      }
      
      Logger.connection(this.clientIP, targetHost, targetPort, 'ATTEMPTING');
      this.connectToTarget(targetHost, targetPort);
      
    } catch (error) {
      Logger.error(`Error parsing connection request: ${error.message}`);
      this.sendReply(REPLY_CODES.GENERAL_FAILURE);
    }
  }
  
  connectToTarget(host, port) {
    this.targetSocket = new net.Socket();
    
    this.targetSocket.connect(port, host, () => {
      Logger.connection(this.clientIP, host, port, 'CONNECTED');
      this.sendReply(REPLY_CODES.SUCCESS);
      this.state = 'TUNNELING';
      this.startTunneling();
    });
    
    this.targetSocket.on('error', (error) => {
      Logger.error(`Target connection error: ${error.message}`);
      if (this.state !== 'TUNNELING') {
        this.sendReply(REPLY_CODES.CONNECTION_REFUSED);
      }
      this.cleanup();
    });
    
    this.targetSocket.on('close', () => {
      Logger.connection(this.clientIP, host, port, 'DISCONNECTED');
      this.cleanup();
    });
  }
  
  sendReply(replyCode) {
    // Send SOCKS5 reply: VER REP RSV ATYP BND.ADDR BND.PORT
    const reply = Buffer.alloc(10);
    reply[0] = SOCKS_VERSION;
    reply[1] = replyCode;
    reply[2] = 0x00; // Reserved
    reply[3] = ADDRESS_TYPES.IPV4;
    // BND.ADDR (4 bytes) and BND.PORT (2 bytes) set to 0
    
    this.clientSocket.write(reply);
  }
  
  startTunneling() {
    // Pipe data between client and target
    this.clientSocket.pipe(this.targetSocket);
    this.targetSocket.pipe(this.clientSocket);
    
    Logger.debug(`Tunneling established for ${this.clientIP}`);
  }
  
  handleError(error) {
    Logger.error(`Client socket error: ${error.message}`);
    this.cleanup();
  }
  
  cleanup() {
    if (this.targetSocket && !this.targetSocket.destroyed) {
      this.targetSocket.destroy();
    }
    if (this.clientSocket && !this.clientSocket.destroyed) {
      this.clientSocket.destroy();
    }
    Logger.debug(`Connection cleaned up for ${this.clientIP}`);
  }
}

module.exports = SOCKS5Handler;