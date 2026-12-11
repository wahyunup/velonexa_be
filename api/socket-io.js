import "dotenv/config";
import { createServer } from "node:http";
import jwt from "jsonwebtoken";
import { Server } from "socket.io";
import { socketHandler } from "../socket/index.js";

const server = createServer();
const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:3000",
  process.env.PRODUCTION_URL,
].filter(Boolean);

const io = new Server(server, {
  path: "/api/socket-io/socket.io",
  transports: ["websocket"],
  cors: {
    origin: allowedOrigins,
    methods: ["GET", "POST"],
    credentials: true,
  },
});

io.use((socket, next) => {
  const token = socket.handshake.auth?.token;
  if (!token) {
    return next(new Error("Unauthorized"));
  }

  try {
    const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
    if (!Number.isInteger(decoded.id)) {
      return next(new Error("Unauthorized"));
    }

    socket.userId = decoded.id;
    return next();
  } catch {
    return next(new Error("Unauthorized"));
  }
});

socketHandler(io);

export default server;
