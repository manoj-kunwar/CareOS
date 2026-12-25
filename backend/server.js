import "dotenv/config";
import app from "./app.js";
import connectDb from "./config/mongodb.js";
import connectCloudinary from "./config/cloudinary.js";

const port = process.env.PORT || 4000;

const startServer = async () => {
  try {
    await connectDb();

    try {
      await connectCloudinary();
    } catch (error) {
      // Listings and bookings still work without media uploads; surface the reason clearly.
      console.warn(`Cloudinary not configured — uploads will fail: ${error.message}`);
    }

    app.listen(port, () => console.log(`CareOS API listening on port ${port}`));
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();

export { app };
