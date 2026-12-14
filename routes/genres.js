const express = require("express");
const router = express.Router();
const axios = require("axios");

// ➡️ Route : /genres en GET
// Liste de tous les genres (Action, RPG, Simulation...)
router.get("/genres", async (req, res) => {
  try {
    const response = await axios.get(
      `https://api.rawg.io/api/genres?key=${process.env.RAWG_API_KEY}`,
    );

    // On vide next et previous car ces liens RAWG contiennent la clé API
    response.data.next = null;
    response.data.previous = null;

    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
