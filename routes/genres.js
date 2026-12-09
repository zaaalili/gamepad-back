const express = require("express");
const router = express.Router();
const axios = require("axios");

// ➡️ Route : /api/genres en GET
// Liste de tous les genres (Action, RPG, Simulation...)
router.get("/api/genres", async (req, res) => {
  try {
    const response = await axios.get(
      `https://api.rawg.io/api/genres?key=${process.env.RAWG_API_KEY}`,
    );
    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
