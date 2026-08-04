const adminToken = localStorage.getItem("adminToken");

if (!adminToken) {
  window.location.href = "admin-login.html";
}

const logoutAdmin = document.getElementById("logoutAdmin");

const totalOrdersEl = document.getElementById("totalOrders");
const paidOrdersEl = document.getElementById("paidOrders");
const pendingPaymentsEl = document.getElementById("pendingPayments");
const totalRevenueEl = document.getElementById("totalRevenue");
const totalProductsEl = document.getElementById("totalProducts");
const lowStockProductsEl = document.getElementById("lowStockProducts");
const latestOrdersEl = document.getElementById("latestOrders");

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

function handleUnauthorized() {
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminUser");
  window.location.href = "admin-login.html";
}

async function loadDashboard() {
  try {
    const response = await fetch("/api/admin/dashboard", {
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

      throw new Error(data.message || "Errore caricamento dashboard");
    }

    renderStats(data);
    renderLatestOrders(data.latestOrders || []);

  } catch (error) {
    console.error(error);

    if (latestOrdersEl) {
      latestOrdersEl.innerHTML = `
        <div class="dashboard-error">
          <h3>Errore nel caricamento</h3>
          <p>Controlla che il server sia acceso e che l’accesso admin sia valido.</p>
        </div>
      `;
    }
  }
}

function renderStats(data) {
  if (totalOrdersEl) {
    totalOrdersEl.textContent = data.totalOrders || 0;
  }

  if (paidOrdersEl) {
    paidOrdersEl.textContent = data.paidOrders || 0;
  }

  if (pendingPaymentsEl) {
    pendingPaymentsEl.textContent = data.pendingPayments || 0;
  }

  if (totalRevenueEl) {
    totalRevenueEl.textContent = formatPrice(data.totalRevenue || 0);
  }

  if (totalProductsEl) {
    totalProductsEl.textContent = data.totalProducts || 0;
  }

  if (lowStockProductsEl) {
    lowStockProductsEl.textContent = data.lowStockProducts || 0;
  }
}

function renderLatestOrders(orders) {
  if (!latestOrdersEl) return;

  latestOrdersEl.innerHTML = "";

  if (!orders || orders.length === 0) {
    latestOrdersEl.innerHTML = `
      <div class="dashboard-empty">
        <h3>Nessun ordine recente</h3>
        <p>Quando arriveranno ordini, li vedrai qui.</p>
      </div>
    `;

    return;
  }

  orders.forEach((order) => {
    const orderCard = document.createElement("article");
    orderCard.classList.add("latest-order-card");

    const isPaid = order.statoPagamento === "Pagato";

    orderCard.innerHTML = `
      <div class="latest-order-main">
        <span>${order.codice}</span>
        <h3>${order.cliente?.nome || ""} ${order.cliente?.cognome || ""}</h3>
        <p>${formatDate(order.createdAt)}</p>
      </div>

      <div class="latest-order-info">
        <small>Pagamento</small>
        <strong>${formatPayment(order.pagamento)}</strong>
      </div>

      <div class="latest-order-status">
        <small>Stato</small>
        <strong class="${isPaid ? "paid" : "pending"}">
          ${order.statoPagamento || "-"}
        </strong>
      </div>

      <div class="latest-order-total">
        <small>Totale</small>
        <strong>${formatPrice(order.totaleOrdine)}</strong>
      </div>
    `;

    latestOrdersEl.appendChild(orderCard);
  });
}

if (logoutAdmin) {
  logoutAdmin.addEventListener("click", () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    window.location.href = "admin-login.html";
  });
}

loadDashboard();