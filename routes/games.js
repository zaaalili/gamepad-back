const express = require("express");
// Appel à la fonction Router(), issue du package 'express'
const router = express.Router();
const axios = require("axios");

const Review = require("../models/Review");
const isAuthenticated = require("../middlewares/isAuthenticated");

// ➡️ Route : /api/games en GET
// Liste de tous les jeux vidéos
router.get("/api/games", async (req, res) => {
  try {
    // console.log(req.query)
    const page = req.query.page || 1;
    const page_size = req.query.page_size || 20;

    let url = `https://api.rawg.io/api/games?key=${process.env.RAWG_API_KEY}&page=${page}&page_size=${page_size}`;

    if (req.query.search) {
      url = url + `&search=${req.query.search}`;
    }
    if (req.query.ordering) {
      url = url + `&ordering=${req.query.ordering}`;
    }
    if (req.query.dates) {
      url = url + `&dates=${req.query.dates}`;
    }
    if (req.query.parent_platforms) {
      url = url + `&parent_platforms=${req.query.parent_platforms}`;
    }
    if (req.query.platforms) {
      url = url + `&platforms=${req.query.platforms}`;
    }
    if (req.query.tags) {
      url = url + `&tags=${req.query.tags}`;
    }
    if (req.query.genres) {
      url = url + `&genres=${req.query.genres}`;
    }
    if (req.query.stores) {
      url = url + `&stores=${req.query.stores}`;
    }

    const response = await axios.get(url);
    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/games/:id en GET
// Détails d'un jeu spécifique
router.get("/api/games/:id", async (req, res) => {
  try {
    // console.log(req.params); // { id: '3498' }
    const id = req.params.id;
    const response = await axios.get(
      `https://api.rawg.io/api/games/${id}?key=${process.env.RAWG_API_KEY}`,
    );
    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/games/:id/reviews en POST
// Poster une review sur un jeu spécifique (rating + commentaire liés)
router.post("/api/games/:id/reviews", isAuthenticated, async (req, res) => {
  try {
    const { rating, comment } = req.body;

    if (!rating || !comment) {
      return res
        .status(400)
        .json({ message: "Rating and comment are required" });
    }

    const newReview = new Review({
      gameId: Number(req.params.id),
      rating: Number(rating), // 5 : Exceptional 🎯, 4 : Recommended 👍, 3 : Meh 😐, 1 : Skip ⛔
      comment: comment,
      owner: req.user._id,
    });

    await newReview.save();
    await newReview.populate("owner", "username avatar");

    return res.status(201).json(newReview);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/games/:id/reviews en GET
// Lire les commentaires d'un jeu spécifique
router.get("/api/games/:id/reviews", async (req, res) => {
  try {
    const reviews = await Review.find({ gameId: Number(req.params.id) })
      .populate("owner", "username avatar")
      .sort({ createdAt: -1 });

    return res.status(200).json(reviews);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
