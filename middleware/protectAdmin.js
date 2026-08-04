const jwt = require("jsonwebtoken");
const Admin = require("../models/Admin");

async function protectAdmin(req, res, next) {
  try {
    let token;

    if (
      req.headers.authorization &&
      req.headers.authorization.startsWith("Bearer")
    ) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({
        message: "Accesso non autorizzato, token mancante"
      });
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    const admin = await Admin.findById(decoded.id).select("-password");

    if (!admin) {
      return res.status(401).json({
        message: "Admin non trovato"
      });
    }

    req.admin = admin;

    next();
  } catch (error) {
    console.error("Errore protezione admin:", error);

    res.status(401).json({
      message: "Accesso non autorizzato"
    });
  }
}

module.exports = protectAdmin;