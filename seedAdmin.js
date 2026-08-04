const mongoose = require("mongoose");
require("dotenv").config();

const Admin = require("./models/Admin");

async function seedAdmin() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Database collegato");

    const existingAdmin = await Admin.findOne({ username: "admin" });

    if (existingAdmin) {
      console.log("Admin già esistente");
      process.exit();
    }

    await Admin.create({
      username: "admin",
      password: "Admin12345"
    });

    console.log("Admin creato correttamente");
    console.log("Username: admin");
    console.log("Password: Admin12345");

    process.exit();
  } catch (error) {
    console.error("Errore creazione admin:", error.message);
    process.exit(1);
  }
}

seedAdmin();