const express = require("express");
const bodyParser = require("body-parser");
const session = require("express-session");
const bcrypt = require("bcrypt");
const db = require("./db");

const app = express();

app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static("public"));

app.use(session({
  secret: "secretkey",
  resave: false,
  saveUninitialized: true
}));

// ================= REGISTER =================
app.post("/register", async (req, res) => {
  try {
    const { username, email, password } = req.body;

    const hash = await bcrypt.hash(password, 10);

    const sql =
      "INSERT INTO users (username, email, password_hash) VALUES (?, ?, ?)";

    db.query(sql, [username, email, hash], (err) => {
      if (err) {
        console.log(err);
        return res.send("⚠️ User already exists");
      }
      res.redirect("/login.html");
    });
  } catch (error) {
    console.log(error);
    res.send("❌ Registration error");
  }
});

// ================= LOGIN (EMAIL ONLY) =================
app.post("/login", (req, res) => {
  const { username, password } = req.body; // username field contains email

  const sql = "SELECT * FROM users WHERE email=?";

  db.query(sql, [username], async (err, results) => {
    if (err) {
      console.log(err);
      return res.send("❌ Database error");
    }

    if (results.length === 0) {
      return res.send("❌ Email not found");
    }

    const user = results[0];

    try {
      const match = await bcrypt.compare(password, user.password_hash);

      if (!match) {
        return res.send("❌ Wrong password");
      }

      // store session
      req.session.userId = user.id;
      req.session.username = user.username;

      res.redirect("/dashboard.html");

    } catch (error) {
      console.log(error);
      res.send("❌ Login error");
    }
  });
});

// ================= GET LOGGED USER =================
app.get("/getUser", (req, res) => {
  if (!req.session.userId) {
    return res.json({ username: "" });
  }

  res.json({
    username: req.session.username
  });
});

// ================= ADD TODO =================
app.post("/addTodo", (req, res) => {
  if (!req.session.userId) return res.redirect("/login.html");

  const sql = "INSERT INTO todos (user_id, task) VALUES (?, ?)";

  db.query(sql, [req.session.userId, req.body.task], () => {
    res.redirect("/dashboard.html");
  });
});

// ================= GET TODOS =================
app.get("/getTodos", (req, res) => {
  if (!req.session.userId) return res.json([]);

  const sql = "SELECT * FROM todos WHERE user_id=? ORDER BY id DESC";

  db.query(sql, [req.session.userId], (err, results) => {
    res.json(results);
  });
});

// ================= MARK COMPLETE =================
app.get("/completeTodo/:id", (req, res) => {
  const sql = "UPDATE todos SET status='completed' WHERE id=?";

  db.query(sql, [req.params.id], () => {
    res.redirect("/dashboard.html");
  });
});

// ================= EDIT TODO =================
app.post("/editTodo/:id", (req, res) => {
  if (!req.session.userId) return res.redirect("/login.html");

  const sql = "UPDATE todos SET task=? WHERE id=?";

  db.query(sql, [req.body.task, req.params.id], () => {
    res.redirect("/dashboard.html");
  });
});

// ================= DELETE TODO =================
app.get("/deleteTodo/:id", (req, res) => {
  const sql = "DELETE FROM todos WHERE id=?";

  db.query(sql, [req.params.id], () => {
    res.redirect("/dashboard.html");
  });
});

// ================= LOGOUT =================
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/login.html");
});

app.listen(3000, () => {
  console.log("🚀 Server running on http://localhost:3000");
});