const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");

const Admin = require("../models/Admin");
const Order = require("../models/Order");
const Product = require("../models/Product");
const protectAdmin = require("../middleware/protectAdmin");

const router = express.Router();

/*
  POST /api/admin/login
  Login admin
*/

router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({
        message: "Username e password obbligatori"
      });
    }

    const admin = await Admin.findOne({
      username: username
    });

    if (!admin) {
      return res.status(401).json({
        message: "Credenziali non valide"
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, admin.password);

    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Credenziali non valide"
      });
    }

    const token = jwt.sign(
      {
        id: admin._id,
        username: admin.username
      },
      process.env.JWT_SECRET,
      {
        expiresIn: "7d"
      }
    );

    return res.json({
      message: "Login effettuato correttamente",
      token,
      admin: {
        id: admin._id,
        username: admin.username
      }
    });

  } catch (error) {
    console.error("Errore login admin:", error);

    return res.status(500).json({
      message: "Errore durante il login admin",
      error: error.message
    });
  }
});

/*
  GET /api/admin/me
  Controlla se il token admin è valido
*/

router.get("/me", protectAdmin, async (req, res) => {
  try {
    return res.json({
      message: "Admin autenticato",
      admin: req.admin
    });

  } catch (error) {
    console.error("Errore controllo admin:", error);

    return res.status(500).json({
      message: "Errore durante il controllo admin",
      error: error.message
    });
  }
});

/*
  GET /api/admin/dashboard
  Riepilogo dashboard admin
*/

router.get("/dashboard", protectAdmin, async (req, res) => {
  try {
    const latestOrders = await Order.find()
      .sort({ createdAt: -1 })
      .limit(5);

    const totalOrders = await Order.countDocuments();

    const paidOrders = await Order.countDocuments({
      statoPagamento: "Pagato"
    });

    const pendingPayments = await Order.countDocuments({
      statoPagamento: {
        $ne: "Pagato"
      }
    });

    const totalProducts = await Product.countDocuments();

    const lowStockProducts = await Product.countDocuments({
      quantita: {
        $lte: 5
      }
    });

    const paidOrdersForRevenue = await Order.find({
      statoPagamento: "Pagato"
    });

    const totalRevenue = paidOrdersForRevenue.reduce((total, order) => {
      return total + Number(order.totaleOrdine || 0);
    }, 0);

    return res.json({
      totalOrders,
      paidOrders,
      pendingPayments,
      totalProducts,
      lowStockProducts,
      totalRevenue,
      latestOrders
    });

  } catch (error) {
    console.error("Errore dashboard admin:", error);

    return res.status(500).json({
      message: "Errore nel caricamento della dashboard",
      error: error.message
    });
  }
});

module.exports = router;