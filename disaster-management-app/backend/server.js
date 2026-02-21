const express = require("express");
const cors = require("cors");
const http = require("http");
const path = require("path");
const { Server } = require("socket.io");
const dotenv = require("dotenv");
const connectDB = require("./config/db");

// Load env vars
dotenv.config();

// Connect to MongoDB
connectDB();

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: "*", methods: ["GET", "POST"] },
});

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve uploaded media files (photos/videos) as static assets
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// Pass io to requests BEFORE routes
app.use((req, res, next) => {
  req.io = io;
  next();
});

// Socket.io
io.on("connection", (socket) => {
  console.log("New client connected:", socket.id);
  socket.on("joinSOSRoom", () => {
    socket.join("sos_alerts");
  });
  socket.on("disconnect", () => {
    console.log("Client disconnected:", socket.id);
  });
});

// Health check
app.get("/api/health", (req, res) => {
  const mongoose = require("mongoose");
  const state = mongoose.connection.readyState;
  res.json({ status: "ok", mongodb: state === 1 ? "connected" : "disconnected" });
});

app.get("/", (req, res) => {
  res.json({ message: "Welcome to Disaster Management API" });
});

// Routes
app.use('/api/auth',        require('./routes/authRoutes'));
app.use('/api/users',       require('./routes/userRoutes'));
app.use('/api/alerts',      require('./routes/alertRoutes'));
app.use('/api/locations',   require('./routes/locationRoutes'));
app.use('/api/sos',         require('./routes/sosRoutes'));
app.use('/api/resources',   require('./routes/resourceRoutes'));
app.use('/api/predictions', require('./routes/predictionRoutes'));
app.use('/api/reports',     require('./routes/reportRoutes'));
app.use('/api/analytics',   require('./routes/analyticsRoutes'));
app.use('/api/chatbot',     require('./routes/chatbotRoutes'));
app.use('/api/weather',     require('./routes/weatherRoutes'));
app.use('/api/export',      require('./routes/exportRoutes'));
// Phase 7: Three Major Modules
app.use('/api/incidents',   require('./routes/incidentRoutes'));
app.use('/api/personnel',   require('./routes/rescuePersonnelRoutes'));
app.use('/api/missing',     require('./routes/missingPersonRoutes'));

// Prevent crashes
process.on('uncaughtException', (err) => console.error('Uncaught Exception:', err.message));
process.on('unhandledRejection', (reason) => console.error('Unhandled Rejection:', reason));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`🔍 Health check at http://localhost:${PORT}/api/health`);
});
