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
  favorites: [Number],
});

module.exports = User;
