import { chatSocket } from "./chatSocket.js";
import { notificationSocket } from "./notificationSocket.js";

export const socketHandler = (io) => {
  io.on("connection", (socket) => {
    console.log("socket connected:", socket.id);
    socket.join(`user_${socket.userId}`);

    notificationSocket(io, socket);
    chatSocket(io, socket);

    socket.on("disconnect", () => {
      console.log("socket disconnected:", socket.id);
    });
  });
};
