const mongoose = require("mongoose");

const Collection = mongoose.model("Collection", {
  title: {
    type: String,
    required: true,
  },
  description: String,
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
  },
  games: [
    {
      rawgId: Number,
      name: String,
      background_image: String,
    },
  ],
  createdAt: {
    type: Date,
    default: Date.now,
  },
});

module.exports = Collection;
