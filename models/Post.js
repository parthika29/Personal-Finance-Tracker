const mongoose = require("mongoose");

const postSchema = new mongoose.Schema({
  amount: Number,
  date: String,
  Description: String,
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User"
  }
});

module.exports = mongoose.model("Post", postSchema);
