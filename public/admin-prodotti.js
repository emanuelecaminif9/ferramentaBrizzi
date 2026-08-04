const adminToken = localStorage.getItem("adminToken");

if (!adminToken) {
  window.location.href = "admin-login.html";
}

const productForm = document.getElementById("productForm");
const productFormMessage = document.getElementById("productFormMessage");

const adminProductsList = document.getElementById("adminProductsList");
const emptyProducts = document.getElementById("emptyProducts");
const productsCount = document.getElementById("productsCount");
const refreshProducts = document.getElementById("refreshProducts");

const submitProductBtn = document.getElementById("submitProductBtn");
const cancelEditBtn = document.getElementById("cancelEditBtn");
const logoutAdmin = document.getElementById("logoutAdmin");

const importForm = document.getElementById("importForm");
const csvFile = document.getElementById("csvFile");
const importMessage = document.getElementById("importMessage");

let editingProductId = null;

function formatPrice(price) {
  return new Intl.NumberFormat("it-IT", {
    style: "currency",
    currency: "EUR"
  }).format(price || 0);
}

function createSlug(text) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[àáâãäå]/g, "a")
    .replace(/[èéêë]/g, "e")
    .replace(/[ìíîï]/g, "i")
    .replace(/[òóôõö]/g, "o")
    .replace(/[ùúûü]/g, "u")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

function showFormMessage(text, type = "success") {
  if (!productFormMessage) return;

  productFormMessage.textContent = text;
  productFormMessage.className = `admin-form-message show ${type}`;

  setTimeout(() => {
    productFormMessage.className = "admin-form-message";
    productFormMessage.textContent = "";
  }, 3500);
}

function showImportMessage(text, type = "success") {
  if (!importMessage) return;

  importMessage.textContent = text;
  importMessage.className = `admin-form-message show ${type}`;
}

function handleUnauthorized() {
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminUser");
  window.location.href = "admin-login.html";
}

function getAuthHeaders(json = true) {
  const headers = {
    Authorization: `Bearer ${localStorage.getItem("adminToken")}`
  };

  if (json) {
    headers["Content-Type"] = "application/json";
  }

  return headers;
}

function getProductFormData() {
  const prezzoVecchioValue = document.getElementById("prezzoVecchio").value;
  const pesoValue = document.getElementById("peso").value;

  return {
    codice: document.getElementById("codice").value.trim(),
    nome: document.getElementById("nome").value.trim(),
    slug: document.getElementById("slug").value.trim(),
    categoria: document.getElementById("categoria").value,
    sottocategoria: document.getElementById("sottocategoria").value.trim(),
    marca: document.getElementById("marca").value.trim(),
    descrizione: document.getElementById("descrizione").value.trim(),
    prezzo: Number(document.getElementById("prezzo").value),
    prezzoVecchio: prezzoVecchioValue ? Number(prezzoVecchioValue) : undefined,
    quantita: Number(document.getElementById("quantita").value),
    peso: pesoValue ? Number(pesoValue) : 0,
    immagine: document.getElementById("immagine").value.trim(),
    disponibile: document.getElementById("disponibile").checked,
    spedibile: document.getElementById("spedibile").checked,
    inEvidenza: document.getElementById("inEvidenza").checked
  };
}

function resetFormMode() {
  editingProductId = null;

  if (productForm) {
    productForm.reset();
  }

  document.getElementById("disponibile").checked = true;
  document.getElementById("spedibile").checked = true;
  document.getElementById("inEvidenza").checked = false;

  if (submitProductBtn) {
    submitProductBtn.textContent = "Salva prodotto";
  }

  if (cancelEditBtn) {
    cancelEditBtn.classList.remove("show");
  }
}

function fillFormForEdit(product) {
  editingProductId = product._id;

  document.getElementById("codice").value = product.codice || "";
  document.getElementById("nome").value = product.nome || "";
  document.getElementById("slug").value = product.slug || "";
  document.getElementById("categoria").value = product.categoria || "";
  document.getElementById("sottocategoria").value = product.sottocategoria || "";
  document.getElementById("marca").value = product.marca || "";
  document.getElementById("descrizione").value = product.descrizione || "";
  document.getElementById("prezzo").value = product.prezzo ?? "";
  document.getElementById("prezzoVecchio").value = product.prezzoVecchio ?? "";
  document.getElementById("quantita").value = product.quantita ?? 0;
  document.getElementById("peso").value = product.peso ?? 0;
  document.getElementById("immagine").value = product.immagine || "";
  document.getElementById("disponibile").checked = Boolean(product.disponibile);
  document.getElementById("spedibile").checked = Boolean(product.spedibile);
  document.getElementById("inEvidenza").checked = Boolean(product.inEvidenza);

  if (submitProductBtn) {
    submitProductBtn.textContent = "Salva modifiche";
  }

  if (cancelEditBtn) {
    cancelEditBtn.classList.add("show");
  }

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

async function createProduct(productData) {
  const response = await fetch("/api/products", {
    method: "POST",
    headers: getAuthHeaders(true),
    body: JSON.stringify(productData)
  });

  const data = await response.json();

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      return;
    }

    throw new Error(data.message || "Errore nella creazione del prodotto");
  }

  return data;
}

async function updateProduct(productId, productData) {
  const response = await fetch(`/api/products/${productId}`, {
    method: "PUT",
    headers: getAuthHeaders(true),
    body: JSON.stringify(productData)
  });

  const data = await response.json();

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      return;
    }

    throw new Error(data.message || "Errore nella modifica del prodotto");
  }

  return data;
}

async function deleteProduct(productId) {
  const response = await fetch(`/api/products/${productId}`, {
    method: "DELETE",
    headers: getAuthHeaders(false)
  });

  const data = await response.json();

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      return;
    }

    throw new Error(data.message || "Errore nell'eliminazione del prodotto");
  }

  return data;
}

async function loadProducts() {
  try {
    if (adminProductsList) {
      adminProductsList.innerHTML = `
        <div class="admin-loading">
          Caricamento prodotti...
        </div>
      `;
    }

    const response = await fetch("/api/products?limit=200");

    if (!response.ok) {
      throw new Error("Errore nel caricamento dei prodotti");
    }

    const data = await response.json();

    renderProducts(data.products || [], data.total || 0);
  } catch (error) {
    console.error(error);

    if (adminProductsList) {
      adminProductsList.innerHTML = `
        <div class="admin-error">
          <h3>Errore nel caricamento</h3>
          <p>Controlla che il server sia acceso e che MongoDB sia collegato.</p>
        </div>
      `;
    }
  }
}

function renderProducts(products, total) {
  if (!adminProductsList) return;

  adminProductsList.innerHTML = "";

  if (!products || products.length === 0) {
    if (emptyProducts) {
      emptyProducts.classList.add("show");
    }

    if (productsCount) {
      productsCount.textContent = "0 prodotti trovati";
    }

    return;
  }

  if (emptyProducts) {
    emptyProducts.classList.remove("show");
  }

  if (productsCount) {
    productsCount.textContent =
      total === 1
        ? "1 prodotto trovato"
        : `${total} prodotti trovati`;
  }

  products.forEach((product) => {
    const productCard = document.createElement("article");
    productCard.classList.add("admin-product-card");

    const isAvailable = product.disponibile && product.quantita > 0;

    productCard.innerHTML = `
      <div class="admin-product-image">
        ${
          product.immagine
            ? `<img src="${product.immagine}" alt="${product.nome}">`
            : `<span>${getCategoryIcon(product.categoria)}</span>`
        }
      </div>

      <div class="admin-product-main">
        <span>${product.codice || "-"}</span>
        <h3>${product.nome || "Prodotto senza nome"}</h3>
        <p>${product.descrizione || "Nessuna descrizione inserita."}</p>

        <div class="admin-product-tags">
          <small>${product.categoria || "Categoria"}</small>
          <small>${product.marca || "Marca non inserita"}</small>
          <small class="${isAvailable ? "available" : "not-available"}">
            ${isAvailable ? "Disponibile" : "Esaurito"}
          </small>
        </div>
      </div>

      <div class="admin-product-numbers">
        <div>
          <span>Prezzo</span>
          <strong>${formatPrice(product.prezzo)}</strong>
        </div>

        <div>
          <span>Quantità</span>
          <strong>${product.quantita || 0}</strong>
        </div>
      </div>

      <div class="admin-product-actions">
        <button class="edit-product-btn" data-id="${product._id}">
          Modifica
        </button>

        <button class="delete-product-btn" data-id="${product._id}">
          Elimina
        </button>
      </div>
    `;

    adminProductsList.appendChild(productCard);
  });

  attachProductEvents(products);
}

function attachProductEvents(products) {
  document.querySelectorAll(".delete-product-btn").forEach((button) => {
    button.addEventListener("click", async () => {
      const productId = button.dataset.id;

      const confirmDelete = confirm("Sei sicuro di voler eliminare questo prodotto?");

      if (!confirmDelete) {
        return;
      }

      try {
        await deleteProduct(productId);

        if (editingProductId === productId) {
          resetFormMode();
        }

        await loadProducts();
      } catch (error) {
        console.error(error);
        alert("Errore durante l'eliminazione del prodotto.");
      }
    });
  });

  document.querySelectorAll(".edit-product-btn").forEach((button) => {
    button.addEventListener("click", () => {
      const productId = button.dataset.id;

      const product = products.find((item) => item._id === productId);

      if (!product) {
        alert("Prodotto non trovato.");
        return;
      }

      fillFormForEdit(product);
    });
  });
}

async function importProductsCsv(file) {
  const formData = new FormData();
  formData.append("file", file);

  const response = await fetch("/api/products/import", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${localStorage.getItem("adminToken")}`
    },
    body: formData
  });

  const data = await response.json();

  if (!response.ok) {
    if (response.status === 401) {
      handleUnauthorized();
      return;
    }

    throw new Error(data.message || "Errore durante l'import CSV");
  }

  return data;
}

const nomeInput = document.getElementById("nome");

if (nomeInput) {
  nomeInput.addEventListener("input", () => {
    const nome = nomeInput.value;
    const slugInput = document.getElementById("slug");

    if (!editingProductId && slugInput && !slugInput.value) {
      slugInput.value = createSlug(nome);
    }
  });
}

if (productForm) {
  productForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const productData = getProductFormData();

    try {
      if (editingProductId) {
        await updateProduct(editingProductId, productData);
        showFormMessage("Prodotto modificato correttamente.");
      } else {
        await createProduct(productData);
        showFormMessage("Prodotto aggiunto correttamente.");
      }

      resetFormMode();
      await loadProducts();
    } catch (error) {
      console.error(error);
      showFormMessage(error.message, "error");
    }
  });
}

if (importForm) {
  importForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    if (!csvFile || !csvFile.files || csvFile.files.length === 0) {
      showImportMessage("Seleziona un file CSV.", "error");
      return;
    }

    try {
      showImportMessage("Import in corso...", "success");

      const result = await importProductsCsv(csvFile.files[0]);

      showImportMessage(
        `Import completato. Inseriti: ${result.inserted}, aggiornati: ${result.updated}, errori: ${result.errors}.`,
        "success"
      );

      importForm.reset();
      await loadProducts();
    } catch (error) {
      console.error(error);
      showImportMessage(error.message || "Errore durante l'import CSV.", "error");
    }
  });
}

if (cancelEditBtn) {
  cancelEditBtn.addEventListener("click", () => {
    resetFormMode();
  });
}

if (refreshProducts) {
  refreshProducts.addEventListener("click", loadProducts);
}

if (logoutAdmin) {
  logoutAdmin.addEventListener("click", () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");
    window.location.href = "admin-login.html";
  });
}

resetFormMode();
loadProducts();