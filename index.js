require("dotenv").config();
const express = require("express");
const cors = require("cors");
const axios = require("axios");
const mongoose = require("mongoose");
const cloudinary = require("cloudinary").v2;

const app = express();
app.use(express.json());
app.use(cors());

mongoose.connect(process.env.MONGODB_URI);

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

// console.log(process.env.RAWG_API_KEY);

const gamesRoutes = require("./routes/games");
const platformsRoutes = require("./routes/platforms");
const genresRoutes = require("./routes/genres");
const userRoutes = require("./routes/user");
const collectionsRoutes = require("./routes/collections");
app.use(gamesRoutes);
app.use(platformsRoutes);
app.use(genresRoutes);
app.use(userRoutes);
app.use(collectionsRoutes);

// ➡️ Route de bienvenue
app.get("/", (req, res) => {
  try {
    return res.status(200).json("Welcome to Gamepad ! 👾");
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Routes inexistantes (404)
app.all(/.*/, (req, res) => {
  return res.status(404).json("Not found");
});

// ➡️ Démarrage du serveur
app.listen(process.env.PORT || 3000, () => {
  console.log("Server has started 🎮");
});
