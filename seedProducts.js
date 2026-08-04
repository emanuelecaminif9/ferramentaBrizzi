const mongoose = require("mongoose");
require("dotenv").config();

const Product = require("./models/Product");

const products = [
  {
    codice: "TRAP-001",
    nome: "Trapano a percussione professionale",
    slug: "trapano-a-percussione-professionale",
    categoria: "Utensili Elettrici",
    sottocategoria: "Trapani",
    marca: "Bosch",
    descrizione: "Trapano compatto e potente, ideale per lavori domestici e professionali.",
    prezzo: 89.9,
    prezzoVecchio: 119.9,
    quantita: 12,
    disponibile: true,
    spedibile: true,
    peso: 2.1,
    inEvidenza: true
  },
  {
    codice: "CAC-001",
    nome: "Set cacciaviti professionali 12 pezzi",
    slug: "set-cacciaviti-professionali-12-pezzi",
    categoria: "Utensili Manuali",
    sottocategoria: "Cacciaviti",
    marca: "Beta",
    descrizione: "Set completo con impugnatura ergonomica e punte resistenti.",
    prezzo: 24.9,
    quantita: 30,
    disponibile: true,
    spedibile: true,
    peso: 0.8,
    inEvidenza: true
  },
  {
    codice: "VIT-001",
    nome: "Viti autofilettanti zincate 4x40",
    slug: "viti-autofilettanti-zincate-4x40",
    categoria: "Viti e Bulloni",
    sottocategoria: "Viti",
    marca: "Ferritalia",
    descrizione: "Confezione di viti autofilettanti zincate per legno e metallo leggero.",
    prezzo: 5.5,
    quantita: 250,
    disponibile: true,
    spedibile: true,
    peso: 0.2
  },
  {
    codice: "VER-001",
    nome: "Smalto universale rosso brillante",
    slug: "smalto-universale-rosso-brillante",
    categoria: "Vernici",
    sottocategoria: "Smalti",
    marca: "MaxMeyer",
    descrizione: "Smalto resistente per interni ed esterni, asciugatura rapida.",
    prezzo: 12.5,
    prezzoVecchio: 15.9,
    quantita: 18,
    disponibile: true,
    spedibile: true,
    peso: 1
  },
  {
    codice: "ELE-001",
    nome: "Prolunga elettrica 10 metri",
    slug: "prolunga-elettrica-10-metri",
    categoria: "Elettrico",
    sottocategoria: "Prolunghe",
    marca: "Vimar",
    descrizione: "Prolunga elettrica resistente, ideale per casa, garage e officina.",
    prezzo: 18.9,
    quantita: 22,
    disponibile: true,
    spedibile: true,
    peso: 0.9
  },
  {
    codice: "GIA-001",
    nome: "Tubo irrigazione giardino 25 metri",
    slug: "tubo-irrigazione-giardino-25-metri",
    categoria: "Giardinaggio",
    sottocategoria: "Irrigazione",
    marca: "Claber",
    descrizione: "Tubo flessibile per irrigazione, resistente alla pressione e all’usura.",
    prezzo: 29.9,
    quantita: 15,
    disponibile: true,
    spedibile: true,
    peso: 3.2
  }
];

async function seedProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Database collegato");

    await Product.deleteMany();

    await Product.insertMany(products);

    console.log("Prodotti inseriti correttamente");

    process.exit();
  } catch (error) {
    console.error("Errore seed:", error.message);
    process.exit(1);
  }
}

seedProducts();