import { Router } from "express";
import { getPool } from "../db.js";
import { canonicalUuid } from "../ids.js";

export const messagesRouter = Router();

function mapMessageJoined(row) {
  function peerRef(userIdCol, displayNameAlias) {
    const idVal = row[userIdCol];
    const dn =
      typeof row[displayNameAlias] === "string" &&
      row[displayNameAlias].trim() !== ""
        ? row[displayNameAlias].trim()
        : "";
    const out = { _id: idVal == null ? idVal : String(idVal).toLowerCase() };
    if (dn) out.name = dn;
    return out;
  }

  return {
    _id:
      row.id == null ? row.id : String(row.id).toLowerCase(),
    text: row.text,
    timestamp: row.timestamp,
    senderId: peerRef("sender_id", "sender_display_name"),
    receiverId: peerRef("receiver_id", "receiver_display_name"),
  };
}

messagesRouter.post("/", async (req, res) => {
  try {
    const { senderId, receiverId, text } = req.body ?? {};
    const textStr = typeof text === "string" ? text.trim() : "";

    if (!senderId || !receiverId) {
      return res
        .status(400)
        .json({ error: "senderId and receiverId are required" });
    }

    const senderCanon = canonicalUuid(senderId);
    const recvCanon = canonicalUuid(receiverId);

    if (!senderCanon || !recvCanon) {
      return res
        .status(400)
        .json({ error: "senderId and receiverId must be valid ids" });
    }
    if (!textStr) {
      return res
        .status(400)
        .json({ error: "text is required and cannot be empty" });
    }

    const pool = getPool();

    const { rows: urows } = await pool.query(
      `SELECT id FROM users WHERE id IN ($1, $2)`,
      [senderCanon, recvCanon]
    );
    if (urows.length < 2) {
      return res.status(404).json({ error: "sender or receiver not found" });
    }

    const { rows } = await pool.query(
      `WITH ins AS (
          INSERT INTO messages (sender_id, receiver_id, text)
          VALUES ($1, $2, $3)
          RETURNING id, sender_id, receiver_id, text, timestamp
        )
        SELECT
          ins.id,
          ins.text,
          ins.timestamp,
          ins.sender_id,
          ins.receiver_id,
          su.name AS sender_display_name,
          ru.name AS receiver_display_name
        FROM ins
        JOIN users su ON su.id = ins.sender_id
        JOIN users ru ON ru.id = ins.receiver_id`,
      [senderCanon, recvCanon, textStr]
    );

    const populated = rows[0] ? mapMessageJoined(rows[0]) : null;

    const io = req.app.get("io");
    if (io && populated) {
      io.to(`user:${senderCanon}`).emit("receive_message", populated);
      io.to(`user:${recvCanon}`).emit("receive_message", populated);
    }

    return res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "failed to create message" });
  }
});

messagesRouter.get("/:senderId/:receiverId", async (req, res) => {
  try {
    const { senderId: rawA, receiverId: rawB } = req.params;
    const senderId = canonicalUuid(rawA);
    const receiverId = canonicalUuid(rawB);

    if (!senderId || !receiverId) {
      return res
        .status(400)
        .json({ error: "senderId and receiverId must be valid ids" });
    }

    const { rows } = await getPool().query(
      `SELECT
         m.id,
         m.text,
         m.timestamp,
         m.sender_id,
         m.receiver_id,
         su.name AS sender_display_name,
         ru.name AS receiver_display_name
       FROM messages m
       JOIN users su ON su.id = m.sender_id
       JOIN users ru ON ru.id = m.receiver_id
       WHERE (m.sender_id = $1 AND m.receiver_id = $2)
          OR (m.sender_id = $2 AND m.receiver_id = $1)
       ORDER BY m.timestamp ASC`,
      [senderId, receiverId]
    );

    return res.status(200).json(rows.map(mapMessageJoined));
  } catch (err) {
    console.error(err);
    return res.status(500).json({ error: "failed to fetch messages" });
  }
});
