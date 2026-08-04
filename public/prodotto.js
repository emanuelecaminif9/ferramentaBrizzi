const productDetail = document.getElementById("productDetail");
const productNotFound = document.getElementById("productNotFound");
const cartCount = document.getElementById("cartCount");
const cartToast = document.getElementById("cartToast");

let currentProduct = null;

function formatPrice(price) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(price || 0);
}

function getSlugFromUrl() {
  const params = new URLSearchParams(window.location.search);
  return params.get("slug");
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

function showToast(text) {
  if (!cartToast) return;

  cartToast.textContent = text;
  cartToast.classList.add("show");

  setTimeout(() => {
    cartToast.classList.remove("show");
  }, 2200);
}

async function loadProduct() {
  const slug = getSlugFromUrl();

  if (!slug) {
    showNotFound();
    return;
  }

  try {
    productDetail.innerHTML = `
      <div class="product-detail-loading">
        Caricamento prodotto...
      </div>
    `;

    const response = await fetch(`/api/products/${slug}`);

    if (!response.ok) {
      showNotFound();
      return;
    }

    const product = await response.json();

    currentProduct = product;

    renderProduct(product);
  } catch (error) {
    console.error(error);
    showNotFound();
  }
}

function showNotFound() {
  if (productDetail) {
    productDetail.style.display = "none";
  }

  if (productNotFound) {
    productNotFound.classList.add("show");
  }
}

function renderProduct(product) {
  const isAvailable = product.disponibile && product.quantita > 0;

  productDetail.style.display = "grid";

  productDetail.innerHTML = `
    <div class="product-detail-image">
      ${
        product.immagine
          ? `<img src="${product.immagine}" alt="${product.nome}">`
          : `<span>${getCategoryIcon(product.categoria)}</span>`
      }
    </div>

    <div class="product-detail-info">
      <span class="product-detail-category">
        ${product.categoria || "Prodotto"}
      </span>

      <h1>${product.nome}</h1>

      <p class="product-detail-description">
        ${product.descrizione || "Prodotto disponibile nel nostro catalogo ferramenta."}
      </p>

      <div class="product-detail-meta">
        <div>
          <small>Codice</small>
          <strong>${product.codice || "-"}</strong>
        </div>

        <div>
          <small>Marca</small>
          <strong>${product.marca || "-"}</strong>
        </div>

        <div>
          <small>Sottocategoria</small>
          <strong>${product.sottocategoria || "-"}</strong>
        </div>

        <div>
          <small>Peso</small>
          <strong>${product.peso ? `${product.peso} kg` : "-"}</strong>
        </div>
      </div>

      <div class="product-detail-availability">
        <span class="${isAvailable ? "available" : "not-available"}">
          ${isAvailable ? "Disponibile" : "Esaurito"}
        </span>

        <small>
          ${isAvailable ? `${product.quantita} pezzi disponibili` : "Prodotto momentaneamente non disponibile"}
        </small>
      </div>

      <div class="product-detail-price">
        <strong>${formatPrice(product.prezzo)}</strong>
        ${
          product.prezzoVecchio
            ? `<small>${formatPrice(product.prezzoVecchio)}</small>`
            : ""
        }
      </div>

      <div class="product-detail-actions">
        <button 
          id="addProductToCart" 
          class="btn btn-red"
          ${!isAvailable ? "disabled" : ""}
        >
          ${isAvailable ? "Aggiungi al carrello" : "Non disponibile"}
        </button>

        <a href="catalogo.html" class="btn btn-blue">
          Continua acquisti
        </a>
      </div>
    </div>
  `;

  const addBtn = document.getElementById("addProductToCart");

  if (addBtn) {
    addBtn.addEventListener("click", addCurrentProductToCart);
  }
}

function addCurrentProductToCart() {
  if (!currentProduct) return;

  if (!currentProduct.disponibile || currentProduct.quantita <= 0) {
    showToast("Prodotto non disponibile");
    return;
  }

  const cart = getCart();

  const existingProduct = cart.find((item) => {
    return String(item.id) === String(currentProduct._id);
  });

  if (existingProduct) {
    existingProduct.quantita += 1;
  } else {
    cart.push({
      id: currentProduct._id,
      nome: currentProduct.nome,
      prezzo: currentProduct.prezzo,
      categoria: currentProduct.categoria,
      marca: currentProduct.marca,
      immagine: currentProduct.immagine || "",
      quantita: 1
    });
  }

  saveCart(cart);
  updateCartCount();
  showToast(`${currentProduct.nome} aggiunto al carrello`);
}

updateCartCount();
loadProduct();