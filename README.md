# SOCKS5 Proxy Server

A simple SOCKS5 proxy server implementation in Node.js that supports authentication and TCP traffic tunneling.

## Features

- ✅ SOCKS5 protocol implementation
- ✅ Username/password authentication
- ✅ TCP traffic tunneling
- ✅ Connection logging
- ✅ Configurable via environment variables
- ✅ IPv4 and domain name support
- ✅ Clean error handling and graceful shutdown

## Requirements

- Node.js 14.0.0 or higher
- No external dependencies (uses only Node.js standard library)

## Installation

1. Clone this repository:
```bash
git clone <repository-url>
cd socks5-proxy-server
```

2. Install dependencies (none required, but you can run npm install for completeness):
```bash
npm install
```

## Configuration

The server can be configured using environment variables:

| Variable | Default | Description |
|----------|---------|-------------|
| `PROXY_PORT` | `1080` | Port to listen on |
| `PROXY_USERNAME` | `admin` | Authentication username |
| `PROXY_PASSWORD` | `password123` | Authentication password |
| `VERBOSE` | `false` | Enable verbose logging |

## Usage

### Start the server

```bash
# Using default configuration
npm start

# Or run directly
node server.js

# With custom configuration
PROXY_PORT=8080 PROXY_USERNAME=myuser PROXY_PASSWORD=mypass npm start
```

### Test the proxy

#### Method 1: Using curl with SOCKS5 proxy

```bash
# Test with ipinfo.io (shows your proxy's IP)
curl --socks5-hostname localhost:1080 --proxy-user admin:password123 https://ipinfo.io

# Test with httpbin.org
curl --socks5-hostname localhost:1080 --proxy-user admin:password123 https://httpbin.org/ip
```

#### Method 2: Browser configuration

Configure your browser to use SOCKS5 proxy:
- Host: `localhost`
- Port: `1080`
- Username: `admin`
- Password: `password123`

Then visit any website to test the proxy.

## Example Output

When running the server, you'll see logs like:

```
[2024-01-15T10:30:00.000Z] [INFO] SOCKS5 Proxy Server listening on port 1080
[2024-01-15T10:30:00.001Z] [INFO] Authentication: admin:password123
[2024-01-15T10:30:00.002Z] [INFO] Server ready to accept connections
[2024-01-15T10:30:15.123Z] [CONNECTION] ATTEMPTING: ::ffff:127.0.0.1 -> ipinfo.io:443
[2024-01-15T10:30:15.234Z] [CONNECTION] CONNECTED: ::ffff:127.0.0.1 -> ipinfo.io:443
[2024-01-15T10:30:16.345Z] [CONNECTION] DISCONNECTED: ::ffff:127.0.0.1 -> ipinfo.io:443
```

## Architecture

The server consists of several modules:

- `server.js` - Main server entry point and connection handling
- `socks5.js` - SOCKS5 protocol implementation and state machine
- `config.js` - Configuration management
- `logger.js` - Logging utility

### SOCKS5 Protocol Flow

1. **Authentication Negotiation**: Client requests supported auth methods
2. **Authentication**: Username/password verification
3. **Connection Request**: Client requests connection to target host
4. **Tunneling**: Bidirectional data forwarding between client and target

## Supported SOCKS5 Features

- ✅ Username/password authentication (method 0x02)
- ✅ CONNECT command (0x01)
- ✅ IPv4 addresses (ATYP 0x01)
- ✅ Domain names (ATYP 0x03)
- ❌ IPv6 addresses (ATYP 0x04) - Not implemented
- ❌ BIND command (0x02) - Not implemented
- ❌ UDP ASSOCIATE command (0x03) - Not implemented

## Error Handling

The server handles various error conditions:
- Invalid SOCKS5 handshake
- Authentication failures
- Unsupported commands or address types
- Target connection failures
- Network errors

## Security Considerations

- Uses hardcoded credentials (suitable for development/testing)
- No encryption (SOCKS5 protocol limitation)
- No rate limiting or connection throttling
- No access control lists

For production use, consider:
- Dynamic credential management
- TLS/SSL wrapper
- Rate limiting
- Access control
- Logging to files

## License

MIT License