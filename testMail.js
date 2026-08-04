require("dotenv").config();
const sendEmail = require("./utils/sendEmail");

async function testEmail() {
  try {
    await sendEmail({
      to: process.env.EMAIL_OWNER,
      subject: "Test email ferramenta",
      html: "<h1>Email funzionante</h1><p>Se leggi questa email, Nodemailer funziona.</p>"
    });

    console.log("Email di test inviata");
  } catch (error) {
    console.error("Errore invio email:", error.message);
  }
}

testEmail();