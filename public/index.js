const homeSearchForm = document.getElementById("homeSearchForm");
const homeSearchInput = document.getElementById("homeSearchInput");
const cartCount = document.getElementById("cartCount");

function getCart() {
  return JSON.parse(localStorage.getItem("cart")) || [];
}

function updateCartCount() {
  const cart = getCart();

  const totalItems = cart.reduce((total, item) => {
    return total + Number(item.quantita || item.quantity || 0);
  }, 0);

  if (cartCount) {
    cartCount.textContent = totalItems;
  }
}

if (homeSearchForm && homeSearchInput) {
  homeSearchForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const searchValue = homeSearchInput.value.trim();

    if (!searchValue) {
      window.location.href = "catalogo.html";
      return;
    }

    window.location.href = `catalogo.html?search=${encodeURIComponent(searchValue)}`;
  });
}

updateCartCount();