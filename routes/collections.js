const express = require("express");
const router = express.Router();

const Collection = require("../models/Collection");
const isAuthenticated = require("../middlewares/isAuthenticated");

// ➡️ Route : /api/collections en POST
// Créer une nouvelle collection
router.post("/api/collections", isAuthenticated, async (req, res) => {
  try {
    const { title, description, addFirstGame } = req.body;

    if (!title) {
      return res.status(400).json({ message: "Title is required" });
    }

    const newCollection = new Collection({
      title: title,
      description: description || "",
      owner: req.user._id,
      games: addFirstGame ? [addFirstGame] : [],
    });

    await newCollection.save();
    return res.status(201).json(newCollection);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/collections en GET
// Récupérer toutes les collections de l'utilisateur connecté (sur sa page profil)
router.get("/api/collections", isAuthenticated, async (req, res) => {
  try {
    const collections = await Collection.find({ owner: req.user._id });
    return res.status(200).json(collections);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/collections/:id/games en POST
// Ajouter ou retirer un jeu d'une collection existante
router.post("/api/collections/:id/games", isAuthenticated, async (req, res) => {
  try {
    const { rawgId, name, background_image } = req.body;

    const collection = await Collection.findOne({
      _id: req.params.id,
      owner: req.user._id,
    });

    if (!collection) {
      return res.status(404).json({ message: "Collection not found" });
    }

    const index = collection.games.findIndex(
      (game) => game.rawgId === Number(rawgId),
    );

    if (index > -1) {
      collection.games.splice(index, 1); // Retire si déjà dedans
    } else {
      collection.games.push({
        rawgId: Number(rawgId),
        name: name,
        background_image: background_image,
      });
    }

    await collection.save();
    return res.status(200).json(collection);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
