import { createNotification } from "../src/models/notificationModel.js";

export const notificationSocket = (io, socket) => {
  // User bergabung ke room pribadi untuk menerima notifikasi
  socket.on("join_user", () => {
    socket.join(`user_${socket.userId}`);
    console.log(`User ${socket.userId} joined notification room user_${socket.userId}`);
  });

  // Buat notifikasi dan emit ke target
  socket.on("create_notification", async ({ targetId, type, feedId }) => {
    try {
      const targetIdNumber = Number(targetId);
      const feedIdNumber = feedId == null ? null : Number(feedId);

      if (!Number.isInteger(targetIdNumber) || targetIdNumber <= 0) {
        return socket.emit("notification_error", { msg: "Target notifikasi tidak valid" });
      }
      if (targetIdNumber === socket.userId) {
        return socket.emit("notification_error", { msg: "Tidak dapat membuat notifikasi untuk diri sendiri" });
      }
      if (typeof type !== "string" || type.trim() === "") {
        return socket.emit("notification_error", { msg: "Type notifikasi tidak valid" });
      }
      if (feedId != null && (!Number.isInteger(feedIdNumber) || feedIdNumber <= 0)) {
        return socket.emit("notification_error", { msg: "Feed notifikasi tidak valid" });
      }

      const notif = await createNotification({
        actor_id: socket.userId,
        target_id: targetIdNumber,
        type: type.trim(),
        feed_id: feedIdNumber,
      });

      io.to(`user_${targetIdNumber}`).emit("new_notification", notif);
    } catch (error) {
      console.error("Error create_notification:", error);
    }
  });
};
