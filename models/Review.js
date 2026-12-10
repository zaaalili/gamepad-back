const mongoose = require("mongoose");

const Review = mongoose.model("Review", {
  gameId: {
    type: Number,
    required: true,
  },
  rating: {
    type: Number,
    enum: [5, 4, 3, 1], // 5 : Exceptional 🎯, 4 : Recommended 👍, 3 : Meh 😐, 1 : Skip ⛔
    required: true,
  },
  comment: {
    type: String,
    required: true,
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  createdAt: {
    type: Date,
    default: Date.now,
  },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  dislikes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
});

module.exports = Review;
