const { Server } = require('ws');

const wss = new Server({ noServer: true });

const clients = new Map();

function setupWebSocket(server) {
  wss.on('connection', (ws, req) => {
    const token = req.url.split('token=')[1]?.split('&')[0];
    
    ws.isAlive = true;
    ws.on('pong', () => { ws.isAlive = true; });

    if (token) {
      try {
        const jwt = require('jsonwebtoken');
        const decoded = jwt.verify(token, process.env.JWT_SECRET || 'dev-secret-key');
        ws.userId = decoded.id;
        clients.set(decoded.id, ws);
      } catch (e) {
        console.log('Invalid token for WebSocket');
      }
    }

    ws.on('message', (message) => {
      try {
        const data = JSON.parse(message);
        if (data.type === 'auth' && data.token) {
          const jwt = require('jsonwebtoken');
          const decoded = jwt.verify(data.token, process.env.JWT_SECRET || 'dev-secret-key');
          ws.userId = decoded.id;
          clients.set(decoded.id, ws);
        }
      } catch (e) {}
    });

    ws.on('close', () => {
      if (ws.userId) {
        clients.delete(ws.userId);
      }
    });
  });

  setInterval(() => {
    wss.clients.forEach((ws) => {
      if (!ws.isAlive) return ws.terminate();
      ws.isAlive = false;
      ws.ping();
    });
  }, 30000);

  server.on('upgrade', (request, socket, head) => {
    if (request.url.startsWith('/ws')) {
      wss.handleUpgrade(request, socket, head, (ws) => {
        wss.emit('connection', ws, request);
      });
    }
  });
}

function broadcastToUser(userId, type, data) {
  const ws = clients.get(userId);
  if (ws && ws.readyState === 1) {
    ws.send(JSON.stringify({ type, data, timestamp: Date.now() }));
  }
}

function broadcastToAll(type, data) {
  wss.clients.forEach((ws) => {
    if (ws.readyState === 1) {
      ws.send(JSON.stringify({ type, data, timestamp: Date.now() }));
    }
  });
}

module.exports = { setupWebSocket, broadcastToUser, broadcastToAll, clients };