const paymentMessage = document.getElementById("paymentMessage");
const title = document.querySelector(".order-completed-box h1");

async function verifyNexiPayment() {
  const params = new URLSearchParams(window.location.search);
  const orderId = params.get("orderId");

  console.log("pagamento-success-nexi.js caricato");
  console.log("Order ID:", orderId);

  if (!orderId) {
    if (title) title.textContent = "Pagamento non confermato";
    if (paymentMessage) {
      paymentMessage.textContent =
        "ID ordine mancante. Il pagamento non può essere confermato.";
    }
    return;
  }

  try {
    if (paymentMessage) {
      paymentMessage.textContent = "Stiamo confermando il pagamento con Nexi...";
    }

    const response = await fetch("/api/payments/nexi/verify", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        orderId
      })
    });

    const data = await response.json();

    console.log("Risposta verifica Nexi:", data);

    if (!response.ok) {
      throw new Error(data.message || "Errore conferma pagamento Nexi");
    }

    localStorage.removeItem("cart");

    if (title) {
      title.textContent = "Pagamento completato";
    }

    if (paymentMessage) {
      paymentMessage.textContent =
        "Pagamento con carta completato correttamente. Il tuo ordine è stato registrato come pagato.";
    }

  } catch (error) {
    console.error("Errore verifica Nexi:", error);

    if (title) {
      title.textContent = "Pagamento non confermato";
    }

    if (paymentMessage) {
      paymentMessage.textContent =
        error.message || "Il pagamento non è stato confermato. Contatta la ferramenta.";
    }
  }
}

verifyNexiPayment();