const express = require("express");
const router = express.Router();
const axios = require("axios");

const Review = require("../models/Review");
const isAuthenticated = require("../middlewares/isAuthenticated");

// ➡️ Route : /games en GET
// Liste de tous les jeux vidéos
router.get("/games", async (req, res) => {
  try {
    const page = req.query.page || 1;
    const page_size = req.query.page_size || 20;

    let url = `https://api.rawg.io/api/games?key=${process.env.RAWG_API_KEY}&page=${page}&page_size=${page_size}`;

    if (req.query.search) {
      url = url + `&search=${encodeURIComponent(req.query.search)}`;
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

    // On vide next et previous car ces liens RAWG contiennent la clé API
    response.data.next = null;
    response.data.previous = null;

    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /games/:id en GET
// Détails d'un jeu spécifique
router.get("/games/:id", async (req, res) => {
  try {
    const id = req.params.id;
    const response = await axios.get(
      `https://api.rawg.io/api/games/${id}?key=${process.env.RAWG_API_KEY}`,
    );
    return res.status(200).json(response.data);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /games-similar/:id en GET
// 5 jeux semblables à un jeu spécifique (même genre principal)
router.get("/games-similar/:id", async (req, res) => {
  try {
    // Récupérer le jeu pour connaître son genre
    const gameResponse = await axios.get(
      `https://api.rawg.io/api/games/${req.params.id}?key=${process.env.RAWG_API_KEY}`,
    );
    const currentGame = gameResponse.data;
    const genreId = currentGame.genres[0].id;

    // Récupérer 6 jeux du même genre (pour être sur d'en avoir 5)
    const similarGamesResponse = await axios.get(
      `https://api.rawg.io/api/games?key=${process.env.RAWG_API_KEY}&genres=${genreId}&page_size=6`,
    );

    // Garder 5 jeux maximum, sans le jeu actuel
    const similar = [];
    for (let i = 0; i < similarGamesResponse.data.results.length; i++) {
      const game = similarGamesResponse.data.results[i];
      // On ajoute le jeu seulement si ce n'est pas le jeu actuel et si on n'en a pas déjà 5
      if (game.id !== currentGame.id && similar.length < 5) {
        similar.push(game);
      }
    }

    return res.status(200).json(similar);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /reviews/:gameId en POST
// Poster une review sur un jeu spécifique (rating + commentaire liés)
// 5 : Exceptional 🎯, 4 : Recommended 👍, 3 : Meh 😐, 1 : Skip ⛔
router.post("/reviews/:gameId", isAuthenticated, async (req, res) => {
  try {
    const gameId = Number(req.params.gameId);
    const rating = Number(req.body.rating);
    const comment = req.body.comment;

    // Vérifier que les informations sont remplis
    if (!rating || !comment) {
      return res
        .status(400)
        .json({ message: "Rating and comment are required" });
    }

    // Vérifier que la note est autorisée
    const allowedRatings = [1, 3, 4, 5];
    if (!allowedRatings.includes(rating)) {
      return res.status(400).json({ message: "Invalid rating" });
    }

    // Vérifier que l'utilisateur n'a pas déjà posté une review sur ce jeu
    const existingReview = await Review.findOne({
      gameId: gameId,
      owner: req.user._id,
    });
    if (existingReview) {
      return res
        .status(409)
        .json({ message: "You already reviewed this game" });
    }

    // Créer et sauvegarder la review
    const newReview = new Review({
      gameId: Number(req.params.gameId),
      rating: Number(rating),
      comment: comment,
      owner: req.user._id,
    });
    await newReview.save();

    // Remplacer l'id de l'auteur par son pseudo et son avatar
    await newReview.populate("owner", "username avatar");

    return res.status(201).json(newReview);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /reviews/:gameId en GET
// Lire les reviews d'un jeu spécifique (celle qui a le plus de like en premier, les autres de la plus récente à la plus ancienne)
router.get("/reviews/:gameId", async (req, res) => {
  try {
    // Récupérer les reviews du jeu
    const reviews = await Review.find({ gameId: Number(req.params.gameId) })
      .populate("owner", "username avatar")
      .sort({ createdAt: -1 }); // du plus récent au plus ancien

    // Chercher la position de la review qui a le plus de likes
    let bestIndex = 0;
    for (let i = 1; i < reviews.length; i++) {
      // On la remplace seulement si elle a strictement plus de likes (en cas d'égalité, on garde la plus récente)
      if (reviews[i].likes > reviews[bestIndex].likes) {
        bestIndex = i;
      }
    }

    // Mettre la review avec le plus de like en première position
    if (reviews.length > 0) {
      const bestReview = reviews.splice(bestIndex, 1)[0];
      reviews.unshift(bestReview);
    }

    return res.status(200).json(reviews);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /reviews-vote/:reviewId en POST
// Voter pour une review (like 👍 / dislike 👎)
// Re-cliquer sur le même vote l'annule, cliquer sur l'autre change le vote
router.post("/reviews-vote/:reviewId", isAuthenticated, async (req, res) => {
  try {
    const type = req.body.type;

    // Vérifier le type de vote
    if (type !== "like" && type !== "dislike") {
      return res
        .status(400)
        .json({ message: "Type must be 'like' or 'dislike'" });
    }

    // Trouver la review
    const review = await Review.findById(req.params.reviewId);
    if (!review) {
      return res.status(404).json({ message: "Review not found" });
    }

    // Interdire de voter pour sa propre review
    if (String(review.owner) === String(req.user._id)) {
      return res
        .status(403)
        .json({ message: "You can't vote on your own review" });
    }

    // Chercher si l'utilisateur a déjà voté pour cette review
    // position = place de son vote dans sa liste (-1 = pas encore voté)
    let position = -1;
    for (let i = 0; i < req.user.votedReviews.length; i++) {
      if (String(req.user.votedReviews[i].review) === String(review._id)) {
        position = i;
      }
    }

    // Vote de l'utilisateur sur cette review une fois la route terminée :
    // "like", "dislike", ou null s'il n'a plus de vote (vote annulé)
    let userVote = null;

    if (position === -1) {
      // Pas encore voté > on ajoute le vote
      if (type === "like") {
        review.likes = review.likes + 1;
      } else {
        review.dislikes = review.dislikes + 1;
      }
      req.user.votedReviews.push({ review: review._id, vote: type });
      userVote = type;
    } else {
      const previousVote = req.user.votedReviews[position].vote;

      if (previousVote === type) {
        // Même vote qu'avant > on l'annule
        if (type === "like") {
          review.likes = review.likes - 1;
        } else {
          review.dislikes = review.dislikes - 1;
        }
        req.user.votedReviews.splice(position, 1);
        userVote = null;
      } else {
        // Vote différent > on retire l'ancien vote et on remplace par le nouveau vote
        if (type === "like") {
          review.dislikes = review.dislikes - 1;
          review.likes = review.likes + 1;
        } else {
          review.likes = review.likes - 1;
          review.dislikes = review.dislikes + 1;
        }
        req.user.votedReviews[position].vote = type;
        userVote = type;
      }
    }

    // Sauvegarder la review et l'utilisateur
    await review.save();
    await req.user.save();

    return res.status(200).json({
      likes: review.likes,
      dislikes: review.dislikes,
      userVote: userVote,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
