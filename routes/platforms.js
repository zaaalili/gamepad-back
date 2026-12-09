const express = require("express");
// Appel à la fonction Router(), issue du package "express"
const router = express.Router();
const axios = require("axios");

// ➡️ Route : /api/platforms en GET
// Liste de toutes les plateformes de jeu (consoles et supports)
router.get("/api/platforms", async (req, res) => {
  try {
    // console.log(req.query);
    const page = req.query.page || 1;
    const page_size = req.query.page_size || 20;
    const response = await axios.get(
      `https://api.rawg.io/api/platforms?key=${process.env.RAWG_API_KEY}&page=${page}&page_size=${page_size}`,
    );
    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/platforms/lists/parents en GET
// Liste des plateformes de jeu parentes (pour le menu dépliant Platforms dans /games)
router.get("/api/platforms/lists/parents", async (req, res) => {
  try {
    const response = await axios.get(
      `https://api.rawg.io/api/platforms/lists/parents?key=${process.env.RAWG_API_KEY}`,
    );
    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
