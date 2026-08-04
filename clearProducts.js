require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");

async function clearProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Database collegato:", mongoose.connection.name);

    const result = await Product.deleteMany({});

    console.log(`Prodotti eliminati: ${result.deletedCount}`);

    process.exit();
  } catch (error) {
    console.error("Errore eliminazione prodotti:", error);
    process.exit(1);
  }
}

clearProducts();