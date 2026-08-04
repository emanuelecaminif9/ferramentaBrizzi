const cartCount = document.getElementById("cartCount");
const contactForm = document.getElementById("contactForm");
const contactMessage = document.getElementById("contactMessage");

function getCart() {
  return JSON.parse(localStorage.getItem("cart")) || [];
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

function showContactMessage(text, type = "success") {
  if (!contactMessage) return;

  contactMessage.textContent = text;
  contactMessage.className = `contact-message show ${type}`;

  setTimeout(() => {
    contactMessage.className = "contact-message";
    contactMessage.textContent = "";
  }, 3500);
}

if (contactForm) {
  contactForm.addEventListener("submit", (event) => {
    event.preventDefault();

    const nome = document.getElementById("nome").value.trim();
    const telefono = document.getElementById("telefono").value.trim();
    const email = document.getElementById("email").value.trim();
    const oggetto = document.getElementById("oggetto").value.trim();
    const messaggio = document.getElementById("messaggio").value.trim();

    if (!nome || !telefono || !oggetto || !messaggio) {
      showContactMessage("Compila tutti i campi obbligatori.", "error");
      return;
    }

    const whatsappText = `Ciao, sono ${nome}.%0A%0ATelefono: ${telefono}%0AEmail: ${email || "Non inserita"}%0A%0AOggetto: ${oggetto}%0A%0AMessaggio: ${messaggio}`;

    window.open(`https://wa.me/390000000000?text=${whatsappText}`, "_blank");

    contactForm.reset();
    showContactMessage("Richiesta pronta su WhatsApp.", "success");
  });
}

updateCartCount();