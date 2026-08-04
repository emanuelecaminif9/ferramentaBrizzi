const adminToken = localStorage.getItem("adminToken");

if (!adminToken) {
  window.location.href = "admin-login.html";
}

const ordersList = document.getElementById("ordersList");
const emptyOrders = document.getElementById("emptyOrders");
const ordersCount = document.getElementById("ordersCount");
const refreshOrders = document.getElementById("refreshOrders");
const logoutAdmin = document.getElementById("logoutAdmin");

function formatPrice(price) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(Number(price) || 0);
}

function formatDate(date) {
  return new Intl.DateTimeFormat("it-IT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(date));
}

function formatPayment(payment) {
  const payments = {
    paypal: "PayPal",
    nexi: "Nexi",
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

function getPaymentClass(status) {
  if (status === "Pagato") return "paid";
  if (status === "Rimborsato") return "refunded";
  return "pending";
}

function handleUnauthorized() {
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminUser");
  window.location.href = "admin-login.html";
}

async function loadOrders() {
  try {
    if (ordersList) {
      ordersList.innerHTML = `
        <div class="admin-loading">
          Caricamento ordini...
        </div>
      `;
    }

    const response = await fetch("/api/orders", {
      headers: {
        Authorization: `Bearer ${localStorage.getItem("adminToken")}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      throw new Error(data.message || "Errore caricamento ordini");
    }

    renderOrders(data);
  } catch (error) {
    console.error(error);

    if (ordersList) {
      ordersList.innerHTML = `
        <div class="admin-error">
          <h3>Errore nel caricamento</h3>
          <p>Controlla che il server sia acceso e che l’accesso admin sia valido.</p>
        </div>
      `;
    }
  }
}

function renderOrders(orders) {
  if (!ordersList) return;

  ordersList.innerHTML = "";

  if (ordersCount) {
    ordersCount.textContent =
      orders.length === 1
        ? "1 ordine trovato"
        : `${orders.length} ordini trovati`;
  }

  if (!orders || orders.length === 0) {
    if (emptyOrders) {
      emptyOrders.classList.add("show");
    }

    return;
  }

  if (emptyOrders) {
    emptyOrders.classList.remove("show");
  }

  orders.forEach((order) => {
    const orderCard = document.createElement("article");
    orderCard.classList.add("order-card-admin");

    const cliente = order.cliente || {};
    const consegna = order.consegna || {};
    const indirizzo = consegna.indirizzo || {};
    const prodotti = order.prodotti || [];

    const paymentClass = getPaymentClass(order.statoPagamento);

    orderCard.innerHTML = `
      <div class="order-admin-header">
        <div>
          <span>${order.codice}</span>
          <h3>${cliente.nome || ""} ${cliente.cognome || ""}</h3>
          <p>${formatDate(order.createdAt)}</p>
        </div>

        <div class="order-status">
          <span class="${paymentClass}">
            ${order.statoPagamento || "-"}
          </span>
          <strong>${formatPrice(order.totaleOrdine)}</strong>
        </div>
      </div>

      <div class="order-admin-grid">
        <div class="admin-info-box">
          <h4>Cliente</h4>
          <p><strong>Email:</strong> ${cliente.email || "-"}</p>
          <p><strong>Telefono:</strong> ${cliente.telefono || "-"}</p>
        </div>

        <div class="admin-info-box">
          <h4>Consegna</h4>
          <p><strong>Metodo:</strong> ${formatDelivery(consegna.metodo)}</p>

          ${
            consegna.metodo === "home"
              ? `
                <p>${indirizzo.via || "-"}</p>
                <p>${indirizzo.cap || ""} ${indirizzo.citta || ""} ${indirizzo.provincia || ""}</p>
              `
              : `<p>Ritiro presso il punto vendita.</p>`
          }
        </div>

        <div class="admin-info-box">
          <h4>Pagamento</h4>
          <p><strong>Metodo:</strong> ${formatPayment(order.pagamento)}</p>
          <p><strong>Stato:</strong> ${order.statoPagamento || "-"}</p>
          ${
            order.paypalCaptureId
              ? `<p><strong>ID PayPal:</strong> ${order.paypalCaptureId}</p>`
              : ""
          }
        </div>
      </div>

      <div class="admin-products-box">
        <h4>Prodotti ordinati</h4>

        ${
          prodotti.length > 0
            ? prodotti.map((product) => {
                const total = Number(product.prezzo || 0) * Number(product.quantita || 0);

                return `
                  <div class="admin-product-row">
                    <div>
                      <strong>${product.nome || "Prodotto"}</strong>
                      <span>${product.quantita || 0} x ${formatPrice(product.prezzo)}</span>
                    </div>

                    <strong>${formatPrice(total)}</strong>
                  </div>
                `;
              }).join("")
            : `<p>Nessun prodotto trovato.</p>`
        }
      </div>

      ${
        order.note
          ? `
            <div class="admin-note-box">
              <h4>Note cliente</h4>
              <p>${order.note}</p>
            </div>
          `
          : ""
      }

      <div class="admin-total-box">
        <div>
          <span>Totale prodotti</span>
          <strong>${formatPrice(order.totaleProdotti)}</strong>
        </div>

        <div>
          <span>Spedizione</span>
          <strong>${Number(order.costoSpedizione) === 0 ? "Gratis" : formatPrice(order.costoSpedizione)}</strong>
        </div>

        <div>
          <span>Totale ordine</span>
          <strong>${formatPrice(order.totaleOrdine)}</strong>
        </div>
      </div>

      <div class="order-management-box">
        <div class="order-management-field">
          <label>Stato ordine</label>

          <select class="order-status-select" data-id="${order._id}">
            ${createOrderStatusOptions(order.statoOrdine)}
          </select>
        </div>

        <div class="order-management-field">
          <label>Stato pagamento</label>

          <select class="payment-status-select" data-id="${order._id}">
            ${createPaymentStatusOptions(order.statoPagamento)}
          </select>
        </div>

        <button class="save-order-status-btn" data-id="${order._id}">
          Salva stato
        </button>

        <button class="delete-order-btn" data-id="${order._id}">
          Elimina ordine
        </button>
      </div>

      <p class="order-update-message" id="message-${order._id}"></p>
    `;

    ordersList.appendChild(orderCard);
  });

  attachOrderEvents();
}

function createOrderStatusOptions(currentStatus) {
  const statuses = [
    "Nuovo ordine",
    "Pagamento ricevuto",
    "In preparazione",
    "Pronto per il ritiro",
    "Spedito",
    "Completato",
    "Annullato"
  ];

  return statuses
    .map((status) => {
      return `
        <option value="${status}" ${status === currentStatus ? "selected" : ""}>
          ${status}
        </option>
      `;
    })
    .join("");
}

function createPaymentStatusOptions(currentStatus) {
  const statuses = [
    "Da pagare",
    "In attesa pagamento PayPal",
    "In attesa pagamento Nexi",
    "Pagato",
    "Rimborsato",
    "Pagamento annullato"
  ];

  return statuses
    .map((status) => {
      return `
        <option value="${status}" ${status === currentStatus ? "selected" : ""}>
          ${status}
        </option>
      `;
    })
    .join("");
}

function showOrderMessage(orderId, text, type = "success") {
  const message = document.getElementById(`message-${orderId}`);

  if (!message) return;

  message.textContent = text;
  message.className = `order-update-message show ${type}`;

  setTimeout(() => {
    message.className = "order-update-message";
    message.textContent = "";
  }, 3000);
}

async function updateOrderStatus(orderId) {
  const orderStatusSelect = document.querySelector(`.order-status-select[data-id="${orderId}"]`);
  const paymentStatusSelect = document.querySelector(`.payment-status-select[data-id="${orderId}"]`);

  if (!orderStatusSelect || !paymentStatusSelect) {
    showOrderMessage(orderId, "Campi stato non trovati.", "error");
    return;
  }

  const statoOrdine = orderStatusSelect.value;
  const statoPagamento = paymentStatusSelect.value;

  try {
    const response = await fetch(`/api/orders/${orderId}`, {
      method: "PUT",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${localStorage.getItem("adminToken")}`
      },
      body: JSON.stringify({
        statoOrdine,
        statoPagamento
      })
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      throw new Error(data.message || "Errore aggiornamento ordine");
    }

    showOrderMessage(orderId, "Stato ordine aggiornato correttamente.", "success");

    setTimeout(() => {
      loadOrders();
    }, 700);

  } catch (error) {
    console.error(error);
    showOrderMessage(orderId, error.message || "Errore durante il salvataggio.", "error");
  }
}

async function deleteOrder(orderId) {
  const confirmDelete = confirm("Sei sicuro di voler eliminare questo ordine?");

  if (!confirmDelete) {
    return;
  }

  try {
    const response = await fetch(`/api/orders/${orderId}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${localStorage.getItem("adminToken")}`
      }
    });

    const data = await response.json();

    if (!response.ok) {
      if (response.status === 401) {
        handleUnauthorized();
        return;
      }

      throw new Error(data.message || "Errore eliminazione ordine");
    }

    await loadOrders();

  } catch (error) {
    console.error(error);
    alert(error.message || "Errore durante l'eliminazione dell'ordine.");
  }
}

function attachOrderEvents() {
  document.querySelectorAll(".save-order-status-btn").forEach((button) => {
    button.addEventListener("click", () => {
      updateOrderStatus(button.dataset.id);
    });
  });

  document.querySelectorAll(".delete-order-btn").forEach((button) => {
    button.addEventListener("click", () => {
      deleteOrder(button.dataset.id);
    });
  });
}

if (refreshOrders) {
  refreshOrders.addEventListener("click", loadOrders);
}

if (logoutAdmin) {
  logoutAdmin.addEventListener("click", () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    window.location.href = "admin-login.html";
  });
}

loadOrders();