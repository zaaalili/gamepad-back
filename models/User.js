const mongoose = require("mongoose");

const User = mongoose.model("User", {
  email: {
    type: String,
    unique: true,
    required: true,
  },
  username: {
    type: String,
    unique: true,
    required: true,
  },
  avatar: Object,
  token: String,
  hash: String,
  salt: String,
  favorites: [
    {
      rawgId: Number,
      name: String,
      background_image: String,
      category: {
        type: String,
        enum: ["uncategorized", "playing", "completed", "played", "not_played"], // Uncategorized 🎲, Currently playing 🎮, Completed 🏅, Played 🕸️, Not played 🧘‍♀️
        default: "uncategorized",
      },
    },
  ],
  wishlist: [
    {
      rawgId: Number,
      name: String,
      background_image: String,
    },
  ],
});

module.exports = User;
