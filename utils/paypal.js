const axios = require("axios");

function getPayPalBaseUrl() {
  return process.env.PAYPAL_MODE === "live"
    ? "https://api-m.paypal.com"
    : "https://api-m.sandbox.paypal.com";
}

async function getPayPalAccessToken() {
  const auth = Buffer.from(
    `${process.env.PAYPAL_CLIENT_ID}:${process.env.PAYPAL_CLIENT_SECRET}`
  ).toString("base64");

  const response = await axios.post(
    `${getPayPalBaseUrl()}/v1/oauth2/token`,
    "grant_type=client_credentials",
    {
      headers: {
        Authorization: `Basic ${auth}`,
        "Content-Type": "application/x-www-form-urlencoded"
      }
    }
  );

  return response.data.access_token;
}

async function createPayPalOrder({ orderId, total }) {
  const accessToken = await getPayPalAccessToken();

  const response = await axios.post(
    `${getPayPalBaseUrl()}/v2/checkout/orders`,
    {
      intent: "CAPTURE",
      purchase_units: [
        {
          reference_id: String(orderId),
          amount: {
            currency_code: "EUR",
            value: Number(total).toFixed(2)
          }
        }
      ],
      application_context: {
        brand_name: "Ferramenta Brizzi",
        user_action: "PAY_NOW",
        return_url: `${process.env.BASE_URL}/pagamento-success.html`,
        cancel_url: `${process.env.BASE_URL}/pagamento-annullato.html`
      }
    },
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      }
    }
  );

  return response.data;
}

async function capturePayPalOrder(paypalOrderId) {
  const accessToken = await getPayPalAccessToken();

  const response = await axios.post(
    `${getPayPalBaseUrl()}/v2/checkout/orders/${paypalOrderId}/capture`,
    {},
    {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        "Content-Type": "application/json"
      }
    }
  );

  return response.data;
}

module.exports = {
  createPayPalOrder,
  capturePayPalOrder
};