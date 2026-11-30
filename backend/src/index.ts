import { PORT } from "./config";
import { httpServer, io } from "./server";
import { registerSocketHandlers } from "./socket";

registerSocketHandlers(io);

httpServer.listen(PORT, () => {
  console.log(`🚀 Chess server running on port ${PORT}`);
});
