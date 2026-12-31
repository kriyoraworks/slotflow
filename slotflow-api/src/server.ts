import app from "./app.js";
import { env } from "./config/env.js";
import { connectDB } from "./config/db.js";
import "./config/redis.js";

const startServer = async (): Promise<void> => {
  await connectDB();

  app.listen(env.PORT, () => {
    console.log(`SlotFlow API running on http://localhost:${env.PORT}`);
  });
};

startServer();
