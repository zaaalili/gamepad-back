// Import du package express
const express = require("express");
const router = express.Router();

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
const Review = require("../models/Review");
const isAuthenticated = require("../middlewares/isAuthenticated");

// ➡️ Route : /api/user/signup en GET
// Inscription sur le site
router.post("/api/user/signup", async (req, res) => {
  try {
    // Recherche dans la BDD. Est-ce qu'un utilisateur possède cet email ? ou possède déjà cet username ?
    const user = await User.findOne({ email: req.body.email });
    const username = await User.findOne({ username: req.body.username });

    // Si oui, on renvoie un message et on ne procède pas à l'inscription
    if (user) {
      res.status(409).json({ message: "This email already has an account" });
    } else if (username) {
      return res
        .status(409)
        .json({ message: "This username is already taken" });
    } else {
      // l'utilisateur a-t-il bien envoyé les informations requises ?
      if (req.body.email && req.body.password && req.body.username) {
        // Si oui, on peut créer ce nouvel utilisateur

        // Étape 1 : encrypter le mot de passe
        // Générer le token et encrypter le mot de passe
        const token = uid2(64);
        const salt = uid2(64);
        const hash = SHA256(req.body.password + salt).toString(encBase64);

        // Étape 2 : créer le nouvel utilisateur
        const newUser = new User({
          email: req.body.email,
          token: token,
          hash: hash,
          salt: salt,
          username: req.body.username,
        });

        // Étape 3 : sauvegarder ce nouvel utilisateur dans la BDD
        await newUser.save();
        res.status(201).json({
          _id: newUser._id,
          email: newUser.email,
          token: newUser.token,
          username: newUser.username,
        });
      } else {
        // l'utilisateur n'a pas envoyé les informations requises ?
        res.status(400).json({ message: "Missing parameters" });
      }
    }
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/user/login en GET
// Connexion sur le site
router.post("/api/user/login", async (req, res) => {
  try {
    // Recherche dans la BDD. Est-ce qu'un utilisateur possède cet email ?
    const user = await User.findOne({ email: req.body.email });

    // Est-ce que le bon mot de passe à été saisi ?
    if (user) {
      if (
        SHA256(req.body.password + user.salt).toString(encBase64) === user.hash
      ) {
        res.status(200).json({
          _id: user._id,
          token: user.token,
          username: user.username,
          avatar: user.avatar,
          favorites: user.favorites,
          wishlist: user.wishlist,
        });
      } else {
        res.status(401).json({ error: "Unauthorized" });
      }
    } else {
      res.status(400).json({ message: "User not found" });
    }
  } catch (error) {
    console.log(error.message);
    res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/user/avatar en PUT
// Ajouter ou modifier l'avatar depuis la page Profil (possible uniquement une fois l'inscription validé)
router.put(
  "/api/user/avatar",
  isAuthenticated,
  fileUpload(),
  async (req, res) => {
    try {
      if (!req.files || !req.files.avatar) {
        return res.status(400).json({ message: "No picture uploaded" });
      }

      const pictureToUpload = convertToBase64(req.files.avatar);
      const result = await cloudinary.uploader.upload(pictureToUpload, {
        folder: "/gamepad/avatars",
      });

      req.user.avatar = result;
      await req.user.save();

      return res.status(200).json({
        _id: req.user._id,
        email: req.user.email,
        username: req.user.username,
        avatar: req.user.avatar,
        favorites: req.user.favorites,
        wishlist: req.user.wishlist,
      });
    } catch (error) {
      return res.status(500).json({ message: error.message });
    }
  },
);

// ➡️ Route : /api/user/favorites en POST
// Ajouter ou retirer un jeu des favoris
router.post("/api/user/favorites", isAuthenticated, async (req, res) => {
  try {
    const { rawgId, name, background_image, category } = req.body;

    if (!rawgId || !name) {
      return res.status(400).json({ message: "Game info required" });
    }

    const index = req.user.favorites.findIndex(
      (fav) => fav.rawgId === Number(rawgId),
    );

    if (index > -1) {
      // Si le jeu existe déjà et qu'une nouvelle catégorie est envoyée = on met à jour la catégorie
      if (category && req.user.favorites[index].category !== category) {
        req.user.favorites[index].category = category;
      } else {
        // Sinon ("Delete from library" ou clic identique) -> on le supprime
        req.user.favorites.splice(index, 1);
      }
    } else {
      // Nouveau jeu ajouté à la bibliothèque
      req.user.favorites.push({
        rawgId: Number(rawgId),
        name: name,
        background_image: background_image,
        category: category || "uncategorized",
      });
    }

    await req.user.save();
    return res.status(200).json(req.user.favorites);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/user/wishlist en POST
// Ajouter ou retirer un jeu de la wishlist
router.post("/api/user/wishlist", isAuthenticated, async (req, res) => {
  try {
    const { rawgId, name, background_image } = req.body;

    if (!rawgId || !name) {
      return res.status(400).json({ message: "Game info required" });
    }

    const index = req.user.wishlist.findIndex(
      (item) => item.rawgId === Number(rawgId),
    );

    if (index > -1) {
      req.user.wishlist.splice(index, 1); // Retire de la wishlist
    } else {
      req.user.wishlist.push({
        rawgId: Number(rawgId),
        name: name,
        background_image: background_image,
      });
    }

    await req.user.save();
    return res.status(200).json(req.user.wishlist);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

// ➡️ Route : /api/user/reviews en GET
// Récupérer tous les avis postés par l'utilisateur connecté (sur sa page Profil)
router.get("/api/user/reviews", isAuthenticated, async (req, res) => {
  try {
    const userReviews = await Review.find({ owner: req.user._id }).sort({
      createdAt: -1,
    });

    return res.status(200).json(userReviews);
  } catch (error) {
    return res.status(500).json({ message: error.message });
  }
});

module.exports = router;
