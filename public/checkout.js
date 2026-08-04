const cart = JSON.parse(localStorage.getItem("cart")) || [];

const cartCount = document.getElementById("cartCount");
const checkoutItems = document.getElementById("checkoutItems");
const subtotalEl = document.getElementById("subtotal");
const shippingEl = document.getElementById("shipping");
const totalEl = document.getElementById("total");

const checkoutForm = document.getElementById("checkoutForm");

const deliveryInputs = document.querySelectorAll('input[name="delivery"]');
const paymentInputs = document.querySelectorAll('input[name="payment"]');

const shippingFields = document.getElementById("shippingFields");
const paymentMessage = document.getElementById("paymentMessage");

function formatPrice(price) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(Number(price) || 0);
}

function updateCartCount() {
  let count = 0;

  cart.forEach((item) => {
    count += Number(item.quantita || 0);
  });

  if (cartCount) {
    cartCount.textContent = count;
  }
}

function getSubtotal() {
  let subtotal = 0;

  cart.forEach((item) => {
    subtotal += Number(item.prezzo || 0) * Number(item.quantita || 0);
  });

  return subtotal;
}

function getDeliveryMethod() {
  const selected = document.querySelector('input[name="delivery"]:checked');
  return selected ? selected.value : "home";
}

function getPaymentMethod() {
  const selected = document.querySelector('input[name="payment"]:checked');
  return selected ? selected.value : "nexi";
}

function getShippingCost() {
  const subtotal = getSubtotal();
  const delivery = getDeliveryMethod();

  if (delivery === "pickup") {
    return 0;
  }

  if (subtotal >= 79) {
    return 0;
  }

  if (subtotal === 0) {
    return 0;
  }

  return 6.9;
}

function renderItems() {
  if (!checkoutItems) return;

  checkoutItems.innerHTML = "";

  if (cart.length === 0) {
    checkoutItems.innerHTML = `
      <div class="checkout-empty">
        <p>Il carrello è vuoto.</p>
        <a href="catalogo.html">Vai al catalogo</a>
      </div>
    `;
    return;
  }

  cart.forEach((item) => {
    const div = document.createElement("div");
    div.classList.add("checkout-item");

    div.innerHTML = `
      <div>
        <strong>${item.nome}</strong>
        <span>${item.quantita} x ${formatPrice(item.prezzo)}</span>
      </div>
      <b>${formatPrice(item.prezzo * item.quantita)}</b>
    `;

    checkoutItems.appendChild(div);
  });
}

function updateTotals() {
  const subtotal = getSubtotal();
  const shipping = getShippingCost();
  const total = subtotal + shipping;

  if (subtotalEl) {
    subtotalEl.textContent = formatPrice(subtotal);
  }

  if (shippingEl) {
    shippingEl.textContent = shipping === 0 ? "Gratis" : formatPrice(shipping);
  }

  if (totalEl) {
    totalEl.textContent = formatPrice(total);
  }
}

function updateDeliveryFields() {
  const delivery = getDeliveryMethod();

  if (!shippingFields) return;

  if (delivery === "pickup") {
    shippingFields.style.display = "none";
  } else {
    shippingFields.style.display = "block";
  }

  updateTotals();
}

function updatePaymentMessage() {
  if (!paymentMessage) return;

  const payment = getPaymentMethod();

  if (payment === "nexi") {
    paymentMessage.textContent = "Hai scelto carta/Nexi: dopo la conferma ordine verrai reindirizzato alla pagina sicura Nexi.";
  }

  if (payment === "paypal") {
    paymentMessage.textContent = "Hai scelto PayPal: dopo la conferma ordine verrai reindirizzato a PayPal per completare il pagamento.";
  }

  if (payment === "contrassegno") {
    paymentMessage.textContent = "Hai scelto contrassegno: pagherai direttamente alla consegna.";
  }

  if (payment === "negozio") {
    paymentMessage.textContent = "Hai scelto paga in negozio: pagherai al momento del ritiro.";
  }
}

function getCustomerData() {
  return {
    nome: document.getElementById("nome").value.trim(),
    cognome: document.getElementById("cognome").value.trim(),
    email: document.getElementById("email").value.trim(),
    telefono: document.getElementById("telefono").value.trim()
  };
}

function getShippingData() {
  const delivery = getDeliveryMethod();

  if (delivery === "pickup") {
    return {
      metodo: "pickup",
      indirizzo: null
    };
  }

  return {
    metodo: "home",
    indirizzo: {
      via: document.getElementById("indirizzo").value.trim(),
      citta: document.getElementById("citta").value.trim(),
      cap: document.getElementById("cap").value.trim(),
      provincia: document.getElementById("provincia").value.trim(),
      nazione: "Italia"
    }
  };
}

function validateCheckout() {
  if (cart.length === 0) {
    alert("Il carrello è vuoto.");
    return false;
  }

  const cliente = getCustomerData();

  if (!cliente.nome || !cliente.cognome || !cliente.email || !cliente.telefono) {
    alert("Compila tutti i dati cliente.");
    return false;
  }

  const delivery = getDeliveryMethod();

  if (delivery === "home") {
    const indirizzo = document.getElementById("indirizzo").value.trim();
    const citta = document.getElementById("citta").value.trim();
    const cap = document.getElementById("cap").value.trim();
    const provincia = document.getElementById("provincia").value.trim();

    if (!indirizzo || !citta || !cap || !provincia) {
      alert("Compila tutti i dati di spedizione.");
      return false;
    }
  }

  return true;
}

async function sendOrderToBackend(orderData) {
  const response = await fetch("/api/orders", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(orderData)
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Errore nella creazione dell'ordine");
  }

  return data;
}

async function createPayPalPayment(orderId) {
  const response = await fetch("/api/payments/paypal/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      orderId: orderId
    })
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || "Errore nella creazione del pagamento PayPal");
  }

  return data;
}

async function createNexiPayment(orderId) {
  const response = await fetch("/api/payments/nexi/create", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      orderId: orderId
    })
  });

  const data = await response.json();

  if (!response.ok) {
    console.error("Errore Nexi:", data);
    throw new Error(data.message || "Errore nella creazione del pagamento Nexi");
  }

  return data;
}

if (checkoutForm) {
  checkoutForm.addEventListener("submit", async function (event) {
    event.preventDefault();

    if (!validateCheckout()) {
      return;
    }

    const submitButton = checkoutForm.querySelector('button[type="submit"]');

    if (submitButton) {
      submitButton.disabled = true;
      submitButton.textContent = "Elaborazione ordine...";
    }

    const subtotal = getSubtotal();
    const shipping = getShippingCost();
    const total = subtotal + shipping;
    const paymentMethod = getPaymentMethod();

    const orderData = {
      cliente: getCustomerData(),
      consegna: getShippingData(),
      pagamento: paymentMethod,
      prodotti: cart.map((item) => {
        return {
          productId: item.id,
          nome: item.nome,
          categoria: item.categoria,
          prezzo: item.prezzo,
          quantita: item.quantita
        };
      }),
      totaleProdotti: subtotal,
      costoSpedizione: shipping,
      totaleOrdine: total,
      note: document.getElementById("note").value.trim()
    };

    try {
      const savedOrder = await sendOrderToBackend(orderData);

      localStorage.setItem("lastOrder", JSON.stringify({
        codice: savedOrder.codice,
        pagamento: savedOrder.pagamento,
        consegna: savedOrder.consegna.metodo,
        totale: savedOrder.totaleOrdine
      }));

      if (paymentMethod === "paypal") {
        if (submitButton) {
          submitButton.textContent = "Reindirizzamento a PayPal...";
        }

        const paypalData = await createPayPalPayment(savedOrder._id);

        window.location.href = paypalData.approveUrl;
        return;
      }

      if (paymentMethod === "nexi") {
        if (submitButton) {
          submitButton.textContent = "Reindirizzamento a Nexi...";
        }

        const nexiData = await createNexiPayment(savedOrder._id);

        window.location.href = nexiData.hostedPage;
        return;
      }

      localStorage.removeItem("cart");

      window.location.href = "ordine-completato.html";
    } catch (error) {
      console.error(error);
      alert(error.message || "Errore durante il salvataggio dell'ordine. Controlla il server.");

      if (submitButton) {
        submitButton.disabled = false;
        submitButton.textContent = "Conferma ordine";
      }
    }
  });
}

deliveryInputs.forEach((input) => {
  input.addEventListener("change", updateDeliveryFields);
});

paymentInputs.forEach((input) => {
  input.addEventListener("change", updatePaymentMessage);
});

updateCartCount();
renderItems();
updateDeliveryFields();
updatePaymentMessage();
updateTotals();