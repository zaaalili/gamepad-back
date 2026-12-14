// Import du package express
const express = require("express");
const router = express.Router();

const axios = require("axios");

// Import packages uid2 et crypto-js pour encrypter le mot de passe
const uid2 = require("uid2");
const SHA256 = require("crypto-js/sha256");
const encBase64 = require("crypto-js/enc-base64");

// Middleware permettant de recevoir des formData (pour l'avatar/photo de profil)
const fileUpload = require("express-fileupload");
// Fonction permettant de transformer un Buffer en Base64
const convertToBase64 = require("../utils/convertToBase64");
// Import du package cloudinary
const cloudinary = require("cloudinary").v2;

const User = require("../models/User");
const isAuthenticated = require("../middlewares/isAuthenticated");

// ➡️ Route : /user/signup en POST
// Inscription sur le site
router.post("/user/signup", async (req, res) => {
  try {
    const { email, username, password } = req.body;

    // Vérifier que tous les champs sont remplis
    if (!email || !username || !password) {
      return res.status(400).json({ message: "Missing parameters" });
    }

    // Vérifier que l'email n'est pas déjà utilisé
    const emailExists = await User.findOne({ email: email });
    if (emailExists) {
      return res
        .status(409)
        .json({ message: "This email already has an account" });
    }

    // Vérifier que le username n'est pas déjà pris
    const usernameExists = await User.findOne({ username: username });
    if (usernameExists) {
      return res
        .status(409)
        .json({ message: "This username is already taken" });
    }

    // Encrypter le mot de passe et générer le token
    const token = uid2(64);
    const salt = uid2(64);
    const hash = SHA256(password + salt).toString(encBase64);

    // Créer et sauvegarder l'utilisateur
    const newUser = new User({
      email: email,
      username: username,
      token: token,
      hash: hash,
      salt: salt,
    });
    await newUser.save();

    return res.status(201).json({
      _id: newUser._id,
      email: newUser.email,
      username: newUser.username,
      token: newUser.token,
      avatar: newUser.avatar,
      favorites: newUser.favorites,
      votedReviews: newUser.votedReviews,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /user/login en POST
// Connexion sur le site
router.post("/user/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    // Vérifier que les champs sont remplis
    if (!email || !password) {
      return res.status(400).json({ message: "Missing parameters" });
    }

    // Chercher l'utilisateur
    const user = await User.findOne({ email: email });
    if (!user) {
      return res.status(401).json({ message: "Wrong email or password" });
    }

    // Vérifier le mot de passe
    const hashToCheck = SHA256(password + user.salt).toString(encBase64);
    if (hashToCheck !== user.hash) {
      return res.status(401).json({ message: "Wrong email or password" });
    }

    // Connexion réussie
    return res.status(200).json({
      _id: user._id,
      email: user.email,
      username: user.username,
      token: user.token,
      avatar: user.avatar,
      favorites: user.favorites,
      votedReviews: user.votedReviews,
    });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /user/avatar en PUT
// Ajouter ou modifier la photo de profil
router.put("/user/avatar", isAuthenticated, fileUpload(), async (req, res) => {
  try {
    // Vérifier qu'une image a été envoyée
    if (!req.files || !req.files.avatar) {
      return res.status(400).json({ message: "No picture uploaded" });
    }

    // Envoyer l'image sur Cloudinary
    const pictureToUpload = convertToBase64(req.files.avatar);
    const result = await cloudinary.uploader.upload(pictureToUpload);

    // Garder l'objet renvoyé par Cloudinary dans l'utilisateur et sauvegarder
    req.user.avatar = result;
    await req.user.save();

    return res.status(200).json({ avatar: req.user.avatar });
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /user/favorites en POST
// Ajouter un jeu aux favoris
router.post("/user/favorites", isAuthenticated, async (req, res) => {
  try {
    const gameId = Number(req.body.gameId);

    // Vérifier qu'un id est envoyé
    if (!gameId) {
      return res.status(400).json({ message: "Game id required" });
    }

    // Vérifier que le jeu n'est pas déjà dans les favoris
    if (req.user.favorites.includes(gameId)) {
      return res.status(409).json({ message: "Game already in favorites" });
    }

    // Ajouter le jeu et sauvegarder
    req.user.favorites.push(gameId);
    await req.user.save();

    return res.status(201).json(req.user.favorites);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /user/favorites/:gameId en DELETE
// Retirer un jeu des favoris
router.delete("/user/favorites/:gameId", isAuthenticated, async (req, res) => {
  try {
    const gameId = Number(req.params.gameId);

    // Trouver la position du jeu dans le tableau
    const position = req.user.favorites.indexOf(gameId);

    // Si le jeu n'est pas dans les favoris
    if (position === -1) {
      return res.status(404).json({ message: "Game not found in favorites" });
    }

    // Retirer le jeu et sauvegarder
    req.user.favorites.splice(position, 1);
    await req.user.save();

    return res.status(200).json(req.user.favorites);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /user/favorites en GET
// Récupérer les favoris avec les infos de chaque jeu
router.get("/user/favorites", isAuthenticated, async (req, res) => {
  try {
    const games = [];

    // Pour chaque id de jeu en favoris, on demande ses infos à RAWG
    for (let i = 0; i < req.user.favorites.length; i++) {
      const gameId = req.user.favorites[i];
      const response = await axios.get(
        `https://api.rawg.io/api/games/${gameId}?key=${process.env.RAWG_API_KEY}`,
      );
      // On garde les infos utiles
      games.push({
        id: response.data.id,
        name: response.data.name,
        background_image: response.data.background_image,
        rating: response.data.rating,
      });
    }

    return res.status(200).json(games);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
