import { createChat } from "../src/models/chatModel.js";

export const chatSocket = (io, socket) => {
  // User bergabung ke room pribadi berdasarkan user_id
  socket.on("user_join", () => {
    socket.join(`user_${socket.userId}`);
    console.log(`User ${socket.userId} joined room user_${socket.userId}`);
  });

  // Kirim chat baru — simpan ke DB, lalu emit ke room target
  socket.on("send_chat", async ({ target_id, message }) => {
    try {
      const targetId = Number(target_id);
      if (!Number.isInteger(targetId) || targetId <= 0) {
        return socket.emit("chat_error", { msg: "Target chat tidak valid" });
      }
      if (targetId === socket.userId) {
        return socket.emit("chat_error", { msg: "Tidak dapat mengirim pesan ke diri sendiri" });
      }
      if (typeof message !== "string" || message.trim() === "") {
        return socket.emit("chat_error", { msg: "Pesan tidak boleh kosong" });
      }

      const chat = await createChat(socket.userId, targetId, message.trim());

      // Kirim ke penerima
      io.to(`user_${targetId}`).emit("new_chat", chat);

      // Kirim balik ke pengirim juga supaya UI update
      io.to(`user_${socket.userId}`).emit("new_chat", chat);
    } catch (error) {
      console.error("Error send_chat:", error);
      socket.emit("chat_error", { msg: "Gagal mengirim pesan" });
    }
  });
};
