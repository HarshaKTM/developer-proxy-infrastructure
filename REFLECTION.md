Reflection – SOCKS5 Proxy Server Implementation

What I Had to Learn

To be honest, when I first saw this assignment I didn’t really know what SOCKS5 was beyond the fact that it’s “some kind of proxy.” I had never worked with it before, so my first step was Googling around and reading the RFC to try to understand the handshake process. At first it looked complicated because of all the steps (greeting, auth, connect, etc.), but once I broke it down it started to make sense.

Another big thing I had to learn was how to handle raw binary data in Node.js. Normally I work with JSON or higher-level data, so dealing with Buffers, offsets, and endian-ness was pretty new to me. I also had to figure out how to pipe data between two TCP sockets properly so that once the client was authenticated, the traffic would just flow through. This project forced me to go deeper into low-level networking than I had done before, which was actually pretty interesting once I got the hang of it.

How I Approached Debugging

My approach was very trial-and-error at the beginning. I started with the simplest TCP server I could make and then slowly added pieces of the SOCKS5 protocol on top of it. I logged almost everything, including raw hex output of the bytes being exchanged, just so I could see what was happening at each step.

When I tried testing with curl at first, I couldn’t even get past the authentication step. That’s when I realized I needed to check exactly what bytes were coming in for the username and password. Adding those debug logs really helped. The hardest bug I hit was parsing domain names correctly since the length byte changes each time — I messed that up a couple of times before I finally fixed it. At one point I even opened Wireshark and compared my proxy’s handshake with another working SOCKS5 proxy to see what I was doing wrong. That gave me confidence I was moving in the right direction.

What I Would Improve Given More Time

If I had more time, I’d like to make the proxy more complete. Right now, it only supports CONNECT, but SOCKS5 can also handle BIND and UDP ASSOCIATE, which I didn’t get to. I’d also improve IPv6 handling since my implementation mostly focuses on IPv4 and domain names.

On the security side, it would be better to support multiple accounts instead of just one hardcoded username and password. I’d also add rate limiting and access controls so not just anyone could abuse it. From a developer point of view, I’d definitely add automated tests for the handshake and connection steps, because I had to test everything manually this time.

Another improvement would be better logging — right now it just prints to the console, but in a real-world scenario I’d write logs to files with rotation. I’d also make it run as a proper background service with configuration from a file instead of only environment variables. Overall, this project pushed me to learn something completely new, and while it’s not production-ready, I’m happy I managed to go from knowing nothing about SOCKS5 to building a working (and testable) proxy server.