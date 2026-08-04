const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
  {
   codice: {
  type: String,
  default: ""
},
    nome: {
      type: String,
      required: true,
      trim: true
    },

    slug: {
      type: String,
      required: true,
      unique: true,
      trim: true
    },

    categoria: {
      type: String,
      required: true,
      trim: true
    },

    sottocategoria: {
      type: String,
      trim: true
    },

    marca: {
      type: String,
      trim: true
    },

    descrizione: {
      type: String,
      trim: true
    },

    prezzo: {
      type: Number,
      required: true
    },

    prezzoVecchio: {
      type: Number
    },

    quantita: {
      type: Number,
      default: 0
    },

    disponibile: {
      type: Boolean,
      default: true
    },

    spedibile: {
      type: Boolean,
      default: true
    },

    peso: {
      type: Number,
      default: 0
    },

    immagine: {
      type: String,
      default: ""
    },

    inEvidenza: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Product", productSchema);