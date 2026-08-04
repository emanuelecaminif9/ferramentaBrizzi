require("dotenv").config();

const mongoose = require("mongoose");
const Product = require("./models/Product");

async function checkProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    const count = await Product.countDocuments();

    console.log("Database:", mongoose.connection.name);
    console.log("Prodotti nel database:", count);

    const products = await Product.find().limit(10);

    console.log("Primi 10 prodotti:");

    products.forEach((product, index) => {
      console.log(index + 1, {
        nome: product.nome,
        codice: product.codice,
        prezzo: product.prezzo,
        categoria: product.categoria,
        quantita: product.quantita,
        disponibile: product.disponibile
      });
    });

    process.exit();
  } catch (error) {
    console.error("Errore controllo prodotti:", error);
    process.exit(1);
  }
}

checkProducts();