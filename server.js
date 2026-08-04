
const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const path = require("path");
require("dotenv").config();

const productRoutes = require("./routes/products");
const orderRoutes = require("./routes/orders");
const adminRoutes = require("./routes/admin");
const paymentRoutes = require("./routes/payments");
const app = express();

app.use(cors());
app.use(express.json());

// Cartella pubblica del sito
const publicPath = path.join(__dirname, "public");

console.log("Cartella progetto:", __dirname);
console.log("Cartella public:", publicPath);

app.use(express.static(publicPath));

// API backend
app.use("/api/products", productRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);
// Home
app.get("/", (req, res) => {
  res.sendFile(path.join(publicPath, "index.html"));
});

// Test server
app.get("/test", (req, res) => {
  res.send("Server funzionante");
});

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    console.log("Database collegato correttamente");

    const PORT = process.env.PORT || 3000;

    app.listen(PORT, () => {
      console.log(`Server avviato su http://localhost:${PORT}`);
    });
  })
  .catch((error) => {
    console.error("Errore collegamento database:", error.message);
  });