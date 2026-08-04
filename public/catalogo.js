document.addEventListener("DOMContentLoaded", () => {
  const productsGrid = document.getElementById("productsGrid");
  const searchInput = document.getElementById("searchInput");
  const categoryFilter = document.getElementById("categoryFilter");
  const sortSelect = document.getElementById("sortSelect");
  const productsCount = document.getElementById("productsCount");
  const cartCount = document.getElementById("cartCount");
  const loadMoreBtn = document.getElementById("loadMoreBtn");

  let currentPage = 1;
  const productsPerPage = 24;
  let totalPages = 1;
  let loadedProducts = [];

  console.log("catalogo.js caricato");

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
  }

  function getProductId(product) {
    return product._id || product.id;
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

  async function loadCategories() {
    try {
      const response = await fetch("/api/products/categories");
      const data = await response.json();

      console.log("Categorie ricevute:", data);

      if (!response.ok) {
        throw new Error(data.message || "Errore caricamento categorie");
      }

      categoryFilter.innerHTML = "";

      const defaultOption = document.createElement("option");
      defaultOption.value = "";
      defaultOption.textContent = "Tutte le categorie";
      categoryFilter.appendChild(defaultOption);

      const categories = data.categories || [];

      categories.forEach((category) => {
        const option = document.createElement("option");
        option.value = category;
        option.textContent = category;

        categoryFilter.appendChild(option);
      });

    } catch (error) {
      console.error("Errore categorie:", error);
    }
  }

  function getFilters() {
    return {
      search: searchInput.value.trim(),
      categoria: categoryFilter.value,
      sort: sortSelect.value
    };
  }

  async function loadProducts(reset = true) {
    try {
      if (reset) {
        currentPage = 1;
        loadedProducts = [];

        productsGrid.innerHTML = `
          <div class="catalog-loading">
            Caricamento prodotti...
          </div>
        `;
      }

      const filters = getFilters();

      const params = new URLSearchParams();
      params.set("page", currentPage);
      params.set("limit", productsPerPage);

      if (filters.search) {
        params.set("search", filters.search);
      }

      if (filters.categoria) {
        params.set("categoria", filters.categoria);
      }

      if (filters.sort) {
        params.set("sort", filters.sort);
      }

      const url = `/api/products?${params.toString()}`;

      console.log("Chiamata prodotti:", url);

      const response = await fetch(url);
      const data = await response.json();

      console.log("Risposta prodotti:", data);

      if (!response.ok) {
        throw new Error(data.message || "Errore caricamento prodotti");
      }

      const products = data.products || [];
      const totalProducts = data.totalProducts || data.total || products.length;

      totalPages = data.totalPages || 1;

      if (reset) {
        loadedProducts = products;
      } else {
        loadedProducts = loadedProducts.concat(products);
      }

      renderProducts(loadedProducts, totalProducts);

      if (loadMoreBtn) {
        if (currentPage >= totalPages) {
          loadMoreBtn.style.display = "none";
        } else {
          loadMoreBtn.style.display = "inline-flex";
        }
      }

    } catch (error) {
      console.error("Errore prodotti:", error);

      productsGrid.innerHTML = `
        <div class="catalog-empty">
          <h3>Errore nel caricamento prodotti</h3>
          <p>Controlla la console del browser.</p>
        </div>
      `;
    }
  }

  function renderProducts(products, totalProducts) {
    productsGrid.innerHTML = "";

    productsCount.textContent =
      totalProducts === 1
        ? "1 prodotto trovato"
        : `${totalProducts} prodotti trovati`;

    if (!products || products.length === 0) {
      productsGrid.innerHTML = `
        <div class="catalog-empty">
          <h3>Nessun prodotto trovato</h3>
          <p>Prova a modificare ricerca o categoria.</p>
        </div>
      `;
      return;
    }

    products.forEach((product) => {
      const productId = getProductId(product);
      const imageUrl = product.immagine || "";

      const isAvailable =
        product.disponibile !== false &&
        Number(product.quantita || 0) > 0;

      const productCard = document.createElement("article");
      productCard.classList.add("catalog-product-card");

      productCard.innerHTML = `
        <a href="prodotto.html?slug=${product.slug}" class="catalog-product-image">
          ${
            imageUrl
              ? `<img src="${imageUrl}" alt="${product.nome}" loading="lazy">`
              : `<span>${getCategoryIcon(product.categoria)}</span>`
          }
        </a>

        <div class="catalog-product-info">
          <span class="catalog-product-category">
            ${product.categoria || "Prodotto"}
          </span>

          <h3>${product.nome || "Prodotto"}</h3>

          <p>
            ${
              product.descrizione
                ? product.descrizione.substring(0, 100) + "..."
                : "Prodotto disponibile presso Ferramenta Brizzi."
            }
          </p>

          <div class="catalog-product-meta">
            <small>Codice: ${product.codice || "-"}</small>

            <small class="${isAvailable ? "available" : "unavailable"}">
              ${isAvailable ? "Disponibile" : "Esaurito"}
            </small>
          </div>

          <div class="catalog-product-bottom">
            <strong>${formatPrice(product.prezzo)}</strong>

            <div class="catalog-product-actions">
              <a href="prodotto.html?slug=${product.slug}" class="details-btn">
                Dettagli
              </a>

              <button 
                class="add-cart-btn" 
                data-id="${productId}"
                ${isAvailable ? "" : "disabled"}
              >
                Aggiungi
              </button>
            </div>
          </div>
        </div>
      `;

      productsGrid.appendChild(productCard);
    });

    attachCartButtons();
  }

  function attachCartButtons() {
    const buttons = document.querySelectorAll(".add-cart-btn");

    buttons.forEach((button) => {
      button.addEventListener("click", () => {
        const productId = button.dataset.id;

        const product = loadedProducts.find((item) => {
          return String(getProductId(item)) === String(productId);
        });

        if (!product) {
          alert("Prodotto non trovato.");
          return;
        }

        addToCart(product);
      });
    });
  }

  function addToCart(product) {
    const cart = getCart();
    const productId = getProductId(product);

    const existingProduct = cart.find((item) => {
      return String(item.id) === String(productId);
    });

    if (existingProduct) {
      existingProduct.quantita += 1;
    } else {
      cart.push({
        id: productId,
        nome: product.nome,
        slug: product.slug,
        categoria: product.categoria,
        prezzo: Number(product.prezzo) || 0,
        quantita: 1,
        immagine: product.immagine || ""
      });
    }

    saveCart(cart);
    updateCartCount();

    alert("Prodotto aggiunto al carrello.");
  }

  function debounce(callback, delay = 400) {
    let timeout;

    return function () {
      clearTimeout(timeout);

      timeout = setTimeout(() => {
        callback();
      }, delay);
    };
  }

  searchInput.addEventListener(
    "input",
    debounce(() => {
      loadProducts(true);
    }, 400)
  );

  categoryFilter.addEventListener("change", () => {
    loadProducts(true);
  });

  sortSelect.addEventListener("change", () => {
    loadProducts(true);
  });

  loadMoreBtn.addEventListener("click", () => {
    currentPage++;
    loadProducts(false);
  });

  updateCartCount();

  loadCategories().then(() => {
    loadProducts(true);
  });
});