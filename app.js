require("dotenv").config();
const express = require("express");
const mongoose = require("mongoose");
const session = require("express-session");
const bcrypt = require("bcrypt");
const methodOverride = require("method-override");
const path = require("path");

const User = require("./models/User");
const Post = require("./models/Post");
const isLoggedIn = require("./middleware/auth");

const app = express();
const port = 8080;


mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log("MongoDB connected"))
  .catch(err => console.log(err));

// Middleware
app.use(express.urlencoded({ extended: true }));
app.use(methodOverride("_method"));
app.use(express.static(path.join(__dirname, "public")));

app.use(session({
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false
}));


app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));


app.get("/", (req, res) => {
  res.render("home");
});


app.get("/register", (req, res) => {
  res.render("register");
});

app.post("/register", async (req, res) => {
  const { username, password } = req.body;
  const hash = await bcrypt.hash(password, 10);

  const user = new User({ username, password: hash });
  await user.save();

  req.session.userId = user._id;
  res.redirect("/posts");
});

app.get("/invalid",(req,res)=>{
    res.render("invalid.ejs");
})
// Login
app.get("/login", (req, res) => {
  res.render("login");
});

app.post("/login", async (req, res) => {
  const { username, password } = req.body;
  const user = await User.findOne({ username });

  if (!user) return res.redirect("/invalid");

  const valid = await bcrypt.compare(password, user.password);
  if (!valid) return res.redirect("/invalid");

  req.session.userId = user._id;
  res.redirect("/posts");
});

// Logout
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/");
});

// Show Posts
app.get("/posts", isLoggedIn, async (req, res) => {
  const posts = await Post.find({ userId: req.session.userId });
  res.render("index", { posts });
});

// New Post
app.get("/posts/new", isLoggedIn, (req, res) => {
  res.render("new");
});

app.post("/posts", isLoggedIn, async (req, res) => {
  const { amount, date, Description } = req.body;

  await Post.create({
    amount,
    date,
    Description,
    userId: req.session.userId
  });

  res.redirect("/posts");
});

// Edit
app.get("/posts/:id/edit", isLoggedIn, async (req, res) => {
  const post = await Post.findById(req.params.id);
  res.render("edit", { post });
});

app.patch("/posts/:id", isLoggedIn, async (req, res) => {
  await Post.findByIdAndUpdate(req.params.id, {
    Description: req.body.Description
  });
  res.redirect("/posts");
});

// Delete
app.delete("/posts/:id", isLoggedIn, async (req, res) => {
  await Post.findByIdAndDelete(req.params.id);
  res.redirect("/posts");
});

// Dashboard
app.get("/dashboard", isLoggedIn, async (req, res) => {
  const posts = await Post.find({ userId: req.session.userId });

  const totalExpenses = posts.reduce((sum, p) => sum + Number(p.amount), 0);
  const transactionCount = posts.length;

  const categorySummary = {};
  posts.forEach(p => {
    categorySummary[p.Description] =
      (categorySummary[p.Description] || 0) + Number(p.amount);
  });

  res.render("dashboard", {
    totalExpenses,
    transactionCount,
    categorySummary
  });
});

app.listen(port, () => {
  console.log(`Server running on port ${port}`);
});
