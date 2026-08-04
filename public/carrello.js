document.addEventListener("DOMContentLoaded", () => {
  const cartList = document.getElementById("cartList");
  const emptyCart = document.getElementById("emptyCart");
  const cartCount = document.getElementById("cartCount");
  const cartItemsLabel = document.getElementById("cartItemsLabel");

  const subtotalElement = document.getElementById("subtotal");
  const shippingCostElement = document.getElementById("shippingCost");
  const orderTotalElement = document.getElementById("orderTotal");

  const clearCartBtn = document.getElementById("clearCartBtn");
  const checkoutBtn = document.getElementById("checkoutBtn");

  const shippingRadios = document.querySelectorAll('input[name="shipping"]');
  const shippingNote = document.getElementById("shippingNote");

  function formatPrice(price) {
    return new Intl.NumberFormat("it-IT", {
      style: "currency",
      currency: "EUR"
    }).format(Number(price) || 0);
  }

  function getCart() {
    return JSON.parse(localStorage.getItem("cart")) || [];
  }

  function saveCart(cart) {
    localStorage.setItem("cart", JSON.stringify(cart));
  }

  function updateCartCount() {
    const cart = getCart();

    const totalItems = cart.reduce((total, item) => {
      return total + Number(item.quantita || 0);
    }, 0);

    if (cartCount) {
      cartCount.textContent = totalItems;
    }

    if (cartItemsLabel) {
      cartItemsLabel.textContent =
        totalItems === 1
          ? "1 prodotto nel carrello"
          : `${totalItems} prodotti nel carrello`;
    }
  }

  function getSelectedShipping() {
    const selected = document.querySelector('input[name="shipping"]:checked');
    return selected ? selected.value : "home";
  }

  function calculateSubtotal(cart) {
    return cart.reduce((total, item) => {
      return total + Number(item.prezzo || 0) * Number(item.quantita || 0);
    }, 0);
  }

  function calculateShipping(subtotal) {
    const selectedShipping = getSelectedShipping();

    if (selectedShipping === "pickup") {
      return 0;
    }

    if (subtotal === 0) {
      return 0;
    }

    if (subtotal >= 79) {
      return 0;
    }

    return 6.9;
  }

  function updateSummary() {
    const cart = getCart();

    const subtotal = calculateSubtotal(cart);
    const shipping = calculateShipping(subtotal);
    const total = subtotal + shipping;

    if (subtotalElement) {
      subtotalElement.textContent = formatPrice(subtotal);
    }

    if (shippingCostElement) {
      shippingCostElement.textContent =
        shipping === 0 ? "Gratis" : formatPrice(shipping);
    }

    if (orderTotalElement) {
      orderTotalElement.textContent = formatPrice(total);
    }

    const selectedShipping = getSelectedShipping();

    if (shippingNote) {
      if (cart.length === 0) {
        shippingNote.textContent = "Aggiungi prodotti al carrello per calcolare la spedizione.";
      } else if (selectedShipping === "pickup") {
        shippingNote.textContent = "Ritiro gratuito presso il punto vendita.";
      } else if (subtotal >= 79) {
        shippingNote.textContent = "Hai raggiunto la spedizione gratuita.";
      } else {
        const missing = 79 - subtotal;
        shippingNote.textContent = `Spedizione €6,90. Ti mancano ${formatPrice(missing)} per averla gratis.`;
      }
    }

    if (checkoutBtn) {
      if (cart.length === 0) {
        checkoutBtn.classList.add("disabled");
        checkoutBtn.href = "#";
      } else {
        checkoutBtn.classList.remove("disabled");
        checkoutBtn.href = "checkout.html";
      }
    }
  }

  function getCategoryIcon(category) {
    const icons = {
      "Viti e Bulloni": "🔩",
      "Utensili Manuali": "🧰",
      "Utensili Elettrici": "⚙️",
      "Vernici": "🎨",
      "Elettrico": "💡",
      "Giardinaggio": "🌿"
    };

    return icons[category] || "🛠️";
  }

  function renderCart() {
    const cart = getCart();

    if (!cartList) return;

    cartList.innerHTML = "";

    updateCartCount();

    if (cart.length === 0) {
      if (emptyCart) {
        emptyCart.classList.add("show");
      }

      cartList.style.display = "none";

      if (clearCartBtn) {
        clearCartBtn.style.display = "none";
      }

      updateSummary();
      return;
    }

    if (emptyCart) {
      emptyCart.classList.remove("show");
    }

    cartList.style.display = "flex";

    if (clearCartBtn) {
      clearCartBtn.style.display = "block";
    }

    cart.forEach((item) => {
      const cartItem = document.createElement("article");
      cartItem.classList.add("cart-item");

      const itemTotal = Number(item.prezzo || 0) * Number(item.quantita || 0);

      cartItem.innerHTML = `
        <div class="cart-item-image">
          ${
            item.immagine
              ? `<img src="${item.immagine}" alt="${item.nome}">`
              : `<span>${getCategoryIcon(item.categoria)}</span>`
          }
        </div>

        <div class="cart-item-info">
          <span>${item.categoria || "Prodotto"}</span>
          <h3>${item.nome || "Prodotto"}</h3>
          <p>Prezzo unitario: ${formatPrice(item.prezzo)}</p>
        </div>

        <div class="quantity-controls">
          <button class="quantity-btn" data-action="decrease" data-id="${item.id}">
            -
          </button>

          <span>${item.quantita}</span>

          <button class="quantity-btn" data-action="increase" data-id="${item.id}">
            +
          </button>
        </div>

        <div class="cart-item-total">
          <strong>${formatPrice(itemTotal)}</strong>
          <button class="remove-btn" data-id="${item.id}">
            Rimuovi
          </button>
        </div>
      `;

      cartList.appendChild(cartItem);
    });

    attachCartEvents();
    updateSummary();
  }

  function attachCartEvents() {
    const quantityButtons = document.querySelectorAll(".quantity-btn");
    const removeButtons = document.querySelectorAll(".remove-btn");

    quantityButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const productId = String(button.dataset.id);
        const action = button.dataset.action;

        updateQuantity(productId, action);
      });
    });

    removeButtons.forEach((button) => {
      button.addEventListener("click", () => {
        const productId = String(button.dataset.id);

        removeFromCart(productId);
      });
    });
  }

  function updateQuantity(productId, action) {
    const cart = getCart();

    const product = cart.find((item) => {
      return String(item.id) === String(productId);
    });

    if (!product) {
      return;
    }

    if (action === "increase") {
      product.quantita = Number(product.quantita || 0) + 1;
    }

    if (action === "decrease") {
      product.quantita = Number(product.quantita || 0) - 1;

      if (product.quantita <= 0) {
        const updatedCart = cart.filter((item) => {
          return String(item.id) !== String(productId);
        });

        saveCart(updatedCart);
        renderCart();
        return;
      }
    }

    saveCart(cart);
    renderCart();
  }

  function removeFromCart(productId) {
    const cart = getCart();

    const updatedCart = cart.filter((item) => {
      return String(item.id) !== String(productId);
    });

    saveCart(updatedCart);
    renderCart();
  }

  function clearCart() {
    localStorage.removeItem("cart");
    renderCart();
  }

  shippingRadios.forEach((radio) => {
    radio.addEventListener("change", updateSummary);
  });

  if (clearCartBtn) {
    clearCartBtn.addEventListener("click", clearCart);
  }

  if (checkoutBtn) {
    checkoutBtn.addEventListener("click", (event) => {
      const cart = getCart();

      if (cart.length === 0) {
        event.preventDefault();
      }
    });
  }

  renderCart();
});