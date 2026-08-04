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

updateCartCount();