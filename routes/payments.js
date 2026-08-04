const express = require("express");
const Order = require("../models/Order");
const sendEmail = require("../utils/sendEmail");

const {
  createPayPalOrder,
  capturePayPalOrder
} = require("../utils/paypal");

const {
  createNexiHppOrder,
  getNexiOrder
} = require("../utils/nexi");

const router = express.Router();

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
          <h1 style="margin:0;font-size:26px;">Nuovo ordine pagato</h1>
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

          ${
            order.paypalCaptureId
              ? `<p><strong>ID PayPal:</strong> ${order.paypalCaptureId}</p>`
              : ""
          }

          ${
            order.nexiOperationId
              ? `<p><strong>ID Nexi:</strong> ${order.nexiOperationId}</p>`
              : ""
          }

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
          <h1 style="margin:0;font-size:26px;">Pagamento ricevuto</h1>
          <p style="margin:8px 0 0;">
            Ciao ${cliente.nome || ""}, il tuo ordine è stato confermato.
          </p>
        </div>

        <div style="padding:26px;">
          <p>
            Abbiamo ricevuto correttamente il pagamento per il tuo ordine
            <strong>${order.codice}</strong>.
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
            A breve riceverai aggiornamenti sulla preparazione dell’ordine.
          </p>
        </div>
      </div>
    </div>
  `;
}

async function sendPaidOrderEmails(order) {
  try {
    console.log("Invio email pagamento per ordine:", order.codice);

    if (process.env.EMAIL_OWNER) {
      console.log("Invio email al proprietario:", process.env.EMAIL_OWNER);

      await sendEmail({
        to: process.env.EMAIL_OWNER,
        subject: `Ordine pagato ${order.codice}`,
        html: createOwnerEmail(order)
      });
    }

    console.log("Invio email al cliente:", order.cliente.email);

    await sendEmail({
      to: order.cliente.email,
      subject: `Pagamento ricevuto - Ordine ${order.codice}`,
      html: createCustomerEmail(order)
    });

    console.log("Email pagamento inviate correttamente");
  } catch (emailError) {
    console.error("Errore invio email pagamento:", emailError.message);
  }
}

/*
  PAYPAL - CREATE
*/

router.post("/paypal/create", async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        message: "ID ordine mancante"
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        message: "Ordine non trovato"
      });
    }

    if (order.statoPagamento === "Pagato") {
      return res.status(400).json({
        message: "Questo ordine risulta già pagato"
      });
    }

    const paypalOrder = await createPayPalOrder({
      orderId: order._id,
      total: order.totaleOrdine
    });

    const approveLink = paypalOrder.links.find((link) => {
      return link.rel === "approve";
    });

    if (!approveLink) {
      return res.status(500).json({
        message: "Link approvazione PayPal non trovato"
      });
    }

    order.paypalOrderId = paypalOrder.id;
    order.statoPagamento = "In attesa pagamento PayPal";

    await order.save();

    return res.json({
      message: "Pagamento PayPal creato",
      paypalOrderId: paypalOrder.id,
      approveUrl: approveLink.href
    });

  } catch (error) {
    console.error(
      "Errore creazione pagamento PayPal:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      message: "Errore nella creazione del pagamento PayPal",
      error: error.response?.data || error.message
    });
  }
});

/*
  PAYPAL - CAPTURE
*/

router.post("/paypal/capture", async (req, res) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        message: "Token PayPal mancante"
      });
    }

    const order = await Order.findOne({
      paypalOrderId: token
    });

    if (!order) {
      return res.status(404).json({
        message: "Ordine collegato a PayPal non trovato"
      });
    }

    if (order.statoPagamento === "Pagato") {
      return res.json({
        message: "Pagamento già confermato",
        order
      });
    }

    const capture = await capturePayPalOrder(token);

    const captureData =
      capture.purchase_units?.[0]?.payments?.captures?.[0];

    const captureId = captureData?.id || "";
    const captureStatus = captureData?.status || "";

    if (captureStatus !== "COMPLETED") {
      return res.status(400).json({
        message: `Pagamento PayPal non completato. Stato: ${captureStatus || "sconosciuto"}`,
        capture
      });
    }

    order.statoPagamento = "Pagato";
    order.statoOrdine = "Pagamento ricevuto";
    order.paypalCaptureId = captureId;

    await order.save();

    console.log("Pagamento PayPal confermato, invio email ordine:", order.codice);

    await sendPaidOrderEmails(order);

    return res.json({
      message: "Pagamento PayPal completato",
      order,
      capture
    });

  } catch (error) {
    console.error(
      "Errore capture PayPal:",
      error.response?.data || error.message
    );

    return res.status(500).json({
      message: "Errore nella conferma del pagamento PayPal",
      error: error.response?.data || error.message
    });
  }
});

/*
  NEXI - CREATE
*/

router.post("/nexi/create", async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        message: "ID ordine mancante"
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        message: "Ordine non trovato"
      });
    }

    if (order.statoPagamento === "Pagato") {
      return res.status(400).json({
        message: "Questo ordine risulta già pagato"
      });
    }

    const nexiOrder = await createNexiHppOrder({
      orderId: order._id,
      amount: order.totaleOrdine,
      customerEmail: order.cliente?.email
    });

    console.log("Risposta Nexi create:", nexiOrder);

    const hostedPage =
      nexiOrder.hostedPage ||
      nexiOrder.paymentPageUrl ||
      nexiOrder.redirectUrl ||
      nexiOrder.hostedPageUrl;

    if (!hostedPage) {
      return res.status(500).json({
        message: "Link pagamento Nexi non trovato",
        nexiResponse: nexiOrder
      });
    }

    order.nexiOrderId = String(order._id);
    order.nexiSecurityToken = nexiOrder.securityToken || "";
    order.statoPagamento = "In attesa pagamento Nexi";

    await order.save();

    return res.json({
      message: "Pagamento Nexi creato",
      hostedPage,
      nexiResponse: nexiOrder
    });

  } catch (error) {
    console.error("Errore creazione pagamento Nexi:");
    console.error("Status:", error.response?.status);
    console.error("Data:", JSON.stringify(error.response?.data, null, 2));
    console.error("Message:", error.message);

    return res.status(500).json({
      message: "Errore nella creazione del pagamento Nexi",
      error: error.response?.data || error.message
    });
  }
});

/*
  NEXI - VERIFY
*/

router.post("/nexi/verify", async (req, res) => {
  try {
    const { orderId } = req.body;

    if (!orderId) {
      return res.status(400).json({
        message: "ID ordine mancante"
      });
    }

    const order = await Order.findById(orderId);

    if (!order) {
      return res.status(404).json({
        message: "Ordine non trovato"
      });
    }

    if (order.statoPagamento === "Pagato") {
      return res.json({
        message: "Pagamento già confermato",
        order
      });
    }

    const nexiOrder = await getNexiOrder(order.nexiOrderId || order._id);

    console.log("Risposta Nexi verify:", JSON.stringify(nexiOrder, null, 2));

    const operation =
      nexiOrder.operations?.[0] ||
      nexiOrder.operation ||
      null;

    const status =
      operation?.operationResult ||
      operation?.status ||
      nexiOrder.status ||
      "";

    const operationId =
      operation?.operationId ||
      operation?.id ||
      "";

    const isPaid =
      status === "EXECUTED" ||
      status === "AUTHORIZED" ||
      status === "CAPTURED" ||
      status === "COMPLETED";

    if (!isPaid) {
      return res.status(400).json({
        message: `Pagamento Nexi non completato. Stato: ${status || "sconosciuto"}`,
        nexiResponse: nexiOrder
      });
    }

    order.statoPagamento = "Pagato";
    order.statoOrdine = "Pagamento ricevuto";
    order.nexiOperationId = operationId;

    await order.save();

    console.log("Pagamento Nexi confermato, invio email ordine:", order.codice);

    await sendPaidOrderEmails(order);

    return res.json({
      message: "Pagamento Nexi completato",
      order,
      nexiResponse: nexiOrder
    });

  } catch (error) {
    console.error("Errore verifica pagamento Nexi:");
    console.error("Status:", error.response?.status);
    console.error("Data:", JSON.stringify(error.response?.data, null, 2));
    console.error("Message:", error.message);

    return res.status(500).json({
      message: "Errore nella verifica del pagamento Nexi",
      error: error.response?.data || error.message
    });
  }
});

/*
  TEST
*/

router.get("/test", (req, res) => {
  return res.json({
    message: "Rotta pagamenti funzionante"
  });
});

module.exports = router;