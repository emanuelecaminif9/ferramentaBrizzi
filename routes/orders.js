const express = require("express");
const Order = require("../models/Order");
const protectAdmin = require("../middleware/protectAdmin");
const sendEmail = require("../utils/sendEmail");

const router = express.Router();

function generateOrderCode() {
  const now = Date.now();
  const random = Math.floor(Math.random() * 9000) + 1000;

  return `ORD-${now}-${random}`;
}

function formatPrice(price) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(Number(price) || 0);
}

function formatPayment(payment) {
  const payments = {
    nexi: "Nexi / Carta",
    paypal: "PayPal",
    contrassegno: "Contrassegno",
    negozio: "Paga in negozio"
  };

  return payments[payment] || payment || "-";
}

function formatDelivery(delivery) {
  const deliveries = {
    home: "Spedizione a domicilio",
    pickup: "Ritiro in negozio"
  };

  return deliveries[delivery] || delivery || "-";
}

function createProductsRows(products) {
  return products
    .map((product) => {
      const total = Number(product.prezzo || 0) * Number(product.quantita || 0);

      return `
        <tr>
          <td style="padding:10px;border-bottom:1px solid #e5e7eb;">
            ${product.nome || "Prodotto"}
          </td>

          <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:center;">
            ${product.quantita || 0}
          </td>

          <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;">
            ${formatPrice(product.prezzo)}
          </td>

          <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;">
            ${formatPrice(total)}
          </td>
        </tr>
      `;
    })
    .join("");
}

function createOwnerEmail(order) {
  const cliente = order.cliente || {};
  const consegna = order.consegna || {};
  const indirizzo = consegna.indirizzo || {};

  return `
    <div style="font-family:Arial,sans-serif;background:#f3f4f6;padding:30px;">
      <div style="max-width:760px;margin:auto;background:white;border-radius:18px;overflow:hidden;">
        
        <div style="background:#0a2f75;color:white;padding:26px;">
          <h1 style="margin:0;font-size:26px;">Nuovo ordine ricevuto</h1>
          <p style="margin:8px 0 0;">Codice ordine: <strong>${order.codice}</strong></p>
        </div>

        <div style="padding:26px;">
          <h2 style="color:#0a2f75;">Dati cliente</h2>
          <p><strong>Nome:</strong> ${cliente.nome || ""} ${cliente.cognome || ""}</p>
          <p><strong>Email:</strong> ${cliente.email || "-"}</p>
          <p><strong>Telefono:</strong> ${cliente.telefono || "-"}</p>

          <h2 style="color:#0a2f75;margin-top:28px;">Consegna</h2>
          <p><strong>Metodo:</strong> ${formatDelivery(consegna.metodo)}</p>

          ${
            consegna.metodo === "home"
              ? `
                <p><strong>Indirizzo:</strong> ${indirizzo.via || "-"}</p>
                <p><strong>Città:</strong> ${indirizzo.cap || ""} ${indirizzo.citta || ""} ${indirizzo.provincia || ""}</p>
              `
              : `<p>Il cliente ritirerà in negozio.</p>`
          }

          <h2 style="color:#0a2f75;margin-top:28px;">Pagamento</h2>
          <p><strong>Metodo:</strong> ${formatPayment(order.pagamento)}</p>
          <p><strong>Stato pagamento:</strong> ${order.statoPagamento || "-"}</p>

          <h2 style="color:#0a2f75;margin-top:28px;">Prodotti ordinati</h2>

          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr style="background:#f3f4f6;">
                <th style="padding:10px;text-align:left;">Prodotto</th>
                <th style="padding:10px;text-align:center;">Q.tà</th>
                <th style="padding:10px;text-align:right;">Prezzo</th>
                <th style="padding:10px;text-align:right;">Totale</th>
              </tr>
            </thead>

            <tbody>
              ${createProductsRows(order.prodotti || [])}
            </tbody>
          </table>

          <div style="margin-top:28px;background:#f3f4f6;padding:18px;border-radius:14px;">
            <p><strong>Totale prodotti:</strong> ${formatPrice(order.totaleProdotti)}</p>
            <p><strong>Spedizione:</strong> ${
              Number(order.costoSpedizione) === 0
                ? "Gratis"
                : formatPrice(order.costoSpedizione)
            }</p>
            <p style="font-size:20px;color:#d71920;">
              <strong>Totale ordine:</strong> ${formatPrice(order.totaleOrdine)}
            </p>
          </div>

          ${
            order.note
              ? `
                <h2 style="color:#0a2f75;margin-top:28px;">Note cliente</h2>
                <p>${order.note}</p>
              `
              : ""
          }
        </div>
      </div>
    </div>
  `;
}

function createCustomerEmail(order) {
  const cliente = order.cliente || {};

  return `
    <div style="font-family:Arial,sans-serif;background:#f3f4f6;padding:30px;">
      <div style="max-width:720px;margin:auto;background:white;border-radius:18px;overflow:hidden;">
        
        <div style="background:#0a2f75;color:white;padding:26px;">
          <h1 style="margin:0;font-size:26px;">Grazie per il tuo ordine</h1>
          <p style="margin:8px 0 0;">
            Ciao ${cliente.nome || ""}, abbiamo ricevuto il tuo ordine.
          </p>
        </div>

        <div style="padding:26px;">
          <p>
            Il tuo ordine <strong>${order.codice}</strong> è stato registrato correttamente.
            A breve riceverai aggiornamenti.
          </p>

          <h2 style="color:#0a2f75;margin-top:28px;">Riepilogo ordine</h2>

          <table style="width:100%;border-collapse:collapse;">
            <thead>
              <tr style="background:#f3f4f6;">
                <th style="padding:10px;text-align:left;">Prodotto</th>
                <th style="padding:10px;text-align:center;">Q.tà</th>
                <th style="padding:10px;text-align:right;">Totale</th>
              </tr>
            </thead>

            <tbody>
              ${(order.prodotti || [])
                .map((product) => {
                  const total =
                    Number(product.prezzo || 0) * Number(product.quantita || 0);

                  return `
                    <tr>
                      <td style="padding:10px;border-bottom:1px solid #e5e7eb;">
                        ${product.nome || "Prodotto"}
                      </td>

                      <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:center;">
                        ${product.quantita || 0}
                      </td>

                      <td style="padding:10px;border-bottom:1px solid #e5e7eb;text-align:right;">
                        ${formatPrice(total)}
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>

          <div style="margin-top:28px;background:#f3f4f6;padding:18px;border-radius:14px;">
            <p><strong>Pagamento:</strong> ${formatPayment(order.pagamento)}</p>
            <p><strong>Consegna:</strong> ${formatDelivery(order.consegna?.metodo)}</p>
            <p style="font-size:20px;color:#d71920;">
              <strong>Totale ordine:</strong> ${formatPrice(order.totaleOrdine)}
            </p>
          </div>

          <p style="margin-top:28px;color:#6b7280;">
            Se hai domande, rispondi a questa email o contatta direttamente la ferramenta.
          </p>
        </div>
      </div>
    </div>
  `;
}

async function sendOrderEmails(order) {
  try {
    if (process.env.EMAIL_OWNER) {
      await sendEmail({
        to: process.env.EMAIL_OWNER,
        subject: `Nuovo ordine ${order.codice}`,
        html: createOwnerEmail(order)
      });
    }

    await sendEmail({
      to: order.cliente.email,
      subject: `Conferma ordine ${order.codice}`,
      html: createCustomerEmail(order)
    });
  } catch (emailError) {
    console.error("Errore invio email ordine:", emailError.message);
  }
}

/*
  POST /api/orders
  Pubblica: serve al checkout per creare un ordine
*/

router.post("/", async (req, res) => {
  try {
    const {
      cliente,
      consegna,
      pagamento,
      prodotti,
      totaleProdotti,
      costoSpedizione,
      totaleOrdine,
      note
    } = req.body;

    if (!cliente || !prodotti || prodotti.length === 0) {
      return res.status(400).json({
        message: "Dati ordine mancanti"
      });
    }

    if (!cliente.nome || !cliente.cognome || !cliente.email || !cliente.telefono) {
      return res.status(400).json({
        message: "Dati cliente mancanti"
      });
    }

    const statoPagamento =
      pagamento === "paypal"
        ? "In attesa pagamento PayPal"
        : pagamento === "nexi"
          ? "In attesa pagamento Nexi"
          : "Da pagare";

    const order = await Order.create({
      codice: generateOrderCode(),
      cliente,
      consegna,
      pagamento,
      prodotti,
      totaleProdotti,
      costoSpedizione,
      totaleOrdine,
      note,
      statoOrdine: "Nuovo ordine",
      statoPagamento
    });

    /*
      IMPORTANTE:
      - PayPal: email solo dopo pagamento confermato in routes/payments.js
      - Nexi/Carta: email solo dopo pagamento confermato in routes/payments.js
      - Contrassegno: email subito
      - Paga in negozio: email subito
    */

    if (pagamento !== "paypal" && pagamento !== "nexi") {
      await sendOrderEmails(order);
    }

    return res.status(201).json(order);
  } catch (error) {
    console.error("Errore POST /api/orders:", error);

    return res.status(500).json({
      message: "Errore nella creazione dell'ordine",
      error: error.message
    });
  }
});

/*
  GET /api/orders
  Protetta: solo admin loggato può vedere gli ordini
*/

router.get("/", protectAdmin, async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    return res.json(orders);
  } catch (error) {
    console.error("Errore GET /api/orders:", error);

    return res.status(500).json({
      message: "Errore nel caricamento degli ordini",
      error: error.message
    });
  }
});

/*
  GET /api/orders/:id
  Protetta: solo admin loggato può vedere un ordine specifico
*/

router.get("/:id", protectAdmin, async (req, res) => {
  try {
    const order = await Order.findById(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Ordine non trovato"
      });
    }

    return res.json(order);
  } catch (error) {
    console.error("Errore GET /api/orders/:id:", error);

    return res.status(500).json({
      message: "Errore nel caricamento dell'ordine",
      error: error.message
    });
  }
});

/*
  PUT /api/orders/:id
  Protetta: modifica stato ordine/pagamento
*/

router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const { statoOrdine, statoPagamento } = req.body;

    const order = await Order.findByIdAndUpdate(
      req.params.id,
      {
        statoOrdine,
        statoPagamento
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!order) {
      return res.status(404).json({
        message: "Ordine non trovato"
      });
    }

    return res.json(order);
  } catch (error) {
    console.error("Errore PUT /api/orders/:id:", error);

    return res.status(500).json({
      message: "Errore nella modifica dell'ordine",
      error: error.message
    });
  }
});

/*
  DELETE /api/orders/:id
  Protetta: elimina ordine
*/

router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);

    if (!order) {
      return res.status(404).json({
        message: "Ordine non trovato"
      });
    }

    return res.json({
      message: "Ordine eliminato correttamente"
    });
  } catch (error) {
    console.error("Errore DELETE /api/orders/:id:", error);

    return res.status(500).json({
      message: "Errore nell'eliminazione dell'ordine",
      error: error.message
    });
  }
});

module.exports = router;