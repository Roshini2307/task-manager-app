require('dotenv').config();
const http = require('http');
const createApp = require('./app');
const initSocket = require('./config/socket');

const PORT = process.env.PORT || 5000;

const app = createApp();
const httpServer = http.createServer(app);

const io = initSocket(httpServer);
app.set('io', io);

httpServer.listen(PORT, () => {
  console.log(`Task Manager API listening on http://localhost:${PORT}`);
  console.log(`WebSocket server ready for real-time updates`);
});
