const adminLoginForm = document.getElementById("adminLoginForm");
const loginMessage = document.getElementById("loginMessage");

function showLoginMessage(text, type = "error") {
  loginMessage.textContent = text;
  loginMessage.className = `login-message show ${type}`;
}

adminLoginForm.addEventListener("submit", async (event) => {
  event.preventDefault();

  const username = document.getElementById("username").value.trim();
  const password = document.getElementById("password").value.trim();

  try {
    const response = await fetch("/api/admin/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        username,
        password
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.message || "Credenziali non valide");
    }

    localStorage.setItem("adminToken", data.token);
    localStorage.setItem("adminUser", JSON.stringify(data.admin));

    showLoginMessage("Login effettuato correttamente.", "success");

    setTimeout(() => {
      window.location.href = "admin-dashboard.html";
    }, 700);

  } catch (error) {
    console.error(error);
    showLoginMessage(error.message || "Errore durante il login", "error");
  }
});