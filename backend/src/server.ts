import express from "express";
import { createServer } from "http";
import { Server } from "socket.io";
import cors from "cors";
import { FRONTEND_URL } from "./config";

export const app = express();
app.set("trust proxy", 1);
app.use(cors({ origin: FRONTEND_URL, credentials: true }));

app.get("/", (_req, res) => {
  res.send("Chess Server is running!");
});

export const httpServer = createServer(app);

export const io = new Server(httpServer, {
  cors: { origin: FRONTEND_URL, credentials: true },
});
