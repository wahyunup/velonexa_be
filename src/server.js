import http from "http";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import app from "./index.js";
import { socketHandler } from "../socket/index.js";

const port = Number(process.env.PORT) || 3001;

const httpServer = http.createServer(app);

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  process.env.PRODUCTION_URL,
].filter(Boolean);

const io = new Server(httpServer, {
  path: "/api/socket-io/socket.io",
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true,
    allowedHeaders: ["Content-Type", "Authorization"],
  },
  transports: ["websocket", "polling"],
});

io.use((socket, next) => {
  const authorization = socket.handshake.headers.authorization;
  const bearerToken = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : null;
  const token = socket.handshake.auth?.token || bearerToken;

  if (!token) {
    return next(new Error("Unauthorized"));
  }

  try {
    const secret = process.env.ACCESS_TOKEN_SECRET;
    const decoded = jwt.verify(token, secret);
    socket.userId = decoded.id;
    return next();
  } catch (error) {
    return next(new Error("Unauthorized"));
  }
});

socketHandler(io);

httpServer.listen(port, () => {
  console.log(`Velonexa API is running on port ${port} 🤠`);
});
