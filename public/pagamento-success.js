const paymentMessage = document.getElementById("paymentMessage");
const title = document.querySelector(".order-completed-box h1");

async function capturePayment() {
  const params = new URLSearchParams(window.location.search);

  const token = params.get("token");
  const payerId = params.get("PayerID");

  console.log("Token PayPal:", token);
  console.log("PayerID PayPal:", payerId);

  if (!token) {
    if (title) title.textContent = "Pagamento non confermato";
    if (paymentMessage) {
      paymentMessage.textContent = "Token PayPal mancante. Contatta la ferramenta.";
    }
    return;
  }

  try {
    if (paymentMessage) {
      paymentMessage.textContent = "Stiamo confermando il pagamento con PayPal...";
    }

    const response = await fetch("/api/payments/paypal/capture", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ token })
    });

    const data = await response.json();

    console.log("Risposta capture PayPal:", data);

    if (!response.ok) {
      throw new Error(data.message || "Errore conferma pagamento PayPal");
    }

    localStorage.removeItem("cart");

    if (title) {
      title.textContent = "Pagamento completato";
    }

    if (paymentMessage) {
      paymentMessage.textContent =
        "Pagamento completato correttamente. Il tuo ordine è stato registrato come pagato.";
    }

  } catch (error) {
    console.error("Errore capture:", error);

    if (title) {
      title.textContent = "Pagamento non confermato";
    }

    if (paymentMessage) {
      paymentMessage.textContent =
        error.message || "Il pagamento non è stato confermato. Contatta la ferramenta.";
    }
  }
}

capturePayment();