const axios = require("axios");
const crypto = require("crypto");

function getNexiBaseUrl() {
  return process.env.NEXI_BASE_URL;
}

function createCorrelationId() {
  return crypto.randomUUID();
}

async function createNexiHppOrder({ orderId, amount, customerEmail }) {
  const amountInCents = String(Math.round(Number(amount) * 100));

  const response = await axios.post(
    `${getNexiBaseUrl()}/orders/hpp`,
    {
      order: {
        orderId: String(orderId).slice(-18),
        amount: amountInCents,
        currency: "EUR",
        description: `Ordine Ferramenta Brizzi ${String(orderId).slice(-8)}`
      },

      paymentSession: {
        actionType: "PAY",
        amount: amountInCents,
        language: "ita",
        resultUrl: `${process.env.BASE_URL}/pagamento-success-nexi.html?orderId=${orderId}`,
        cancelUrl: `${process.env.BASE_URL}/pagamento-annullato.html`
      },

      customerInfo: {
        cardHolderName: "Cliente Ferramenta Brizzi",
        email: customerEmail || ""
      }
    },
    {
      headers: {
        "X-Api-Key": process.env.NEXI_API_KEY,
        "Correlation-Id": createCorrelationId(),
        "Content-Type": "application/json"
      }
    }
  );

  return response.data;
}

async function getNexiOrder(orderId) {
  const response = await axios.get(
    `${getNexiBaseUrl()}/orders/${String(orderId).slice(-18)}`,
    {
      headers: {
        "X-Api-Key": process.env.NEXI_API_KEY,
        "Correlation-Id": createCorrelationId()
      }
    }
  );

  return response.data;
}

module.exports = {
  createNexiHppOrder,
  getNexiOrder
};