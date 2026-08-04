const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    codice: {
      type: String,
      required: true,
      unique: true
    },

    cliente: {
      nome: {
        type: String,
        required: true
      },
      cognome: {
        type: String,
        required: true
      },
      email: {
        type: String,
        required: true
      },
      telefono: {
        type: String,
        required: true
      }
    },

    consegna: {
      metodo: {
        type: String,
        enum: ["home", "pickup"],
        required: true
      },

      indirizzo: {
        via: String,
        citta: String,
        cap: String,
        provincia: String,
        nazione: {
          type: String,
          default: "Italia"
        }
      }
    },

    pagamento: {
      type: String,
      enum: ["nexi", "paypal", "contrassegno", "negozio"],
      required: true
    },

    prodotti: [
      {
        productId: String,
        nome: String,
        categoria: String,
        prezzo: Number,
        quantita: Number
      }
    ],

    totaleProdotti: {
      type: Number,
      required: true
    },

    costoSpedizione: {
      type: Number,
      default: 0
    },

    totaleOrdine: {
      type: Number,
      required: true
    },

    note: {
      type: String,
      default: ""
    },

    statoOrdine: {
      type: String,
      default: "Nuovo ordine"
    },

    statoPagamento: {
      type: String,
      default: "Da pagare"
    },

    paypalOrderId: {
      type: String,
      default: ""
    },

    paypalCaptureId: {
      type: String,
      default: ""
    },

    nexiOrderId: {
      type: String,
      default: ""
    },

    nexiSecurityToken: {
      type: String,
      default: ""
    },

    nexiOperationId: {
      type: String,
      default: ""
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Order", orderSchema);