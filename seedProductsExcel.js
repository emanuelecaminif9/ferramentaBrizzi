require("dotenv").config();

const mongoose = require("mongoose");
const XLSX = require("xlsx");
const fs = require("fs");
const path = require("path");
const Product = require("./models/Product");

function createSlug(text) {
  return String(text || "")
    .toLowerCase()
    .trim()
    .replace(/[àáâãäå]/g, "a")
    .replace(/[èéêë]/g, "e")
    .replace(/[ìíîï]/g, "i")
    .replace(/[òóôõö]/g, "o")
    .replace(/[ùúûü]/g, "u")
    .replace(/ç/g, "c")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

function getValue(row, possibleNames) {
  for (const name of possibleNames) {
    if (row[name] !== undefined && row[name] !== null && row[name] !== "") {
      return row[name];
    }
  }

  return "";
}

function getValueByKeyword(row, keywords) {
  const keys = Object.keys(row);

  for (const key of keys) {
    const cleanKey = String(key).toLowerCase();

    const found = keywords.some((keyword) => {
      return cleanKey.includes(keyword.toLowerCase());
    });

    if (found && row[key] !== undefined && row[key] !== null && row[key] !== "") {
      return row[key];
    }
  }

  return "";
}

function parsePrice(value) {
  if (value === undefined || value === null || value === "") {
    return 0;
  }

  if (typeof value === "number") {
    return value;
  }

  let cleanValue = String(value)
    .replace("€", "")
    .replace(/\s/g, "")
    .trim();

  /*
    Gestisce formati tipo:
    1.234,56
    1234,56
    1234.56
  */

  if (cleanValue.includes(",") && cleanValue.includes(".")) {
    cleanValue = cleanValue.replace(/\./g, "").replace(",", ".");
  } else {
    cleanValue = cleanValue.replace(",", ".");
  }

  return Number(cleanValue) || 0;
}

function parseQuantity(value) {
  if (value === undefined || value === null || value === "") {
    return 999;
  }

  const parsed = Number(
    String(value)
      .replace(",", ".")
      .trim()
  );

  if (!parsed || parsed <= 0) {
    return 999;
  }

  return parsed;
}

function normalizeImagePath(value) {
  if (!value) return "";

  const imagePath = String(value).trim();

  if (!imagePath) return "";

  if (imagePath.startsWith("http://") || imagePath.startsWith("https://")) {
    return imagePath;
  }

  if (imagePath.startsWith("/uploads/products/")) {
    return imagePath;
  }

  const normalized = imagePath.replace(/\\/g, "/");
  const fileName = normalized.split("/").pop();

  if (!fileName) return "";

  return `/uploads/products/${fileName}`;
}

function findImageByCode(codice) {
  if (!codice) return "";

  const uploadsDir = path.join(__dirname, "public", "uploads", "products");

  const extensions = [".jpg", ".jpeg", ".png", ".webp"];

  for (const ext of extensions) {
    const filePath = path.join(uploadsDir, `${codice}${ext}`);

    if (fs.existsSync(filePath)) {
      return `/uploads/products/${codice}${ext}`;
    }
  }

  return "";
}

async function importProducts() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Database collegato:", mongoose.connection.name);

    const workbook = XLSX.readFile("Prodotti.xlsx");
    const sheetName = workbook.SheetNames[0];

    console.log("Foglio letto:", sheetName);

    const sheet = workbook.Sheets[sheetName];

    const rows = XLSX.utils.sheet_to_json(sheet, {
      defval: ""
    });

    console.log("Prodotti trovati nel file:", rows.length);

    if (rows.length > 0) {
      console.log("Colonne trovate nell'Excel:");
      console.log(Object.keys(rows[0]));
    }

    let created = 0;
    let updated = 0;
    let skipped = 0;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];

      const nome = String(
        getValue(row, [
          "nome",
          "Nome",
          "NOME",
          "prodotto",
          "Prodotto",
          "PRODOTTO",
          "descrizione",
          "Descrizione",
          "DESCRIZIONE",
          "Articolo",
          "articolo",
          "ARTICOLO",
          "Nome prodotto",
          "Nome Prodotto",
          "Descrizione Articolo",
          "DESCRIZIONE ARTICOLO"
        ]) ||
        getValueByKeyword(row, [
          "descrizione",
          "articolo",
          "prodotto",
          "nome"
        ])
      ).trim();

      if (!nome) {
        skipped++;
        continue;
      }

      let codice = String(
        getValue(row, [
          "codice",
          "Codice",
          "CODICE",
          "codice articolo",
          "Codice articolo",
          "Codice Articolo",
          "CODICE ARTICOLO",
          "SKU",
          "sku",
          "Cod. Articolo",
          "Cod.Articolo",
          "Codice prodotto",
          "Codice Prodotto",
          "ID",
          "id",
          "Barcode",
          "barcode",
          "Codice a barre",
          "Codice A Barre"
        ]) ||
        getValueByKeyword(row, [
          "codice",
          "sku",
          "barcode",
          "articolo"
        ])
      ).trim();

      if (!codice) {
        codice = `AUTO-${i + 1}-${Date.now()}`;
      }

      const descrizione = String(
        getValue(row, [
          "descrizione completa",
          "Descrizione completa",
          "Descrizione Completa",
          "descrizione prodotto",
          "Descrizione prodotto",
          "Descrizione Prodotto",
          "descrizione",
          "Descrizione",
          "DESCRIZIONE",
          "note",
          "Note",
          "NOTE"
        ]) ||
        getValueByKeyword(row, [
          "descrizione",
          "note",
          "dettaglio"
        ])
      ).trim();

      const categoria = String(
        getValue(row, [
          "categoria",
          "Categoria",
          "CATEGORIA",
          "reparto",
          "Reparto",
          "REPARTO",
          "famiglia",
          "Famiglia",
          "FAMIGLIA",
          "gruppo",
          "Gruppo",
          "GRUPPO",
          "settore",
          "Settore"
        ]) ||
        getValueByKeyword(row, [
          "categoria",
          "reparto",
          "famiglia",
          "gruppo",
          "settore"
        ])
      ).trim() || "Prodotto";

      const marca = String(
        getValue(row, [
          "marca",
          "Marca",
          "MARCA",
          "brand",
          "Brand",
          "BRAND",
          "fornitore",
          "Fornitore",
          "FORNITORE",
          "produttore",
          "Produttore"
        ]) ||
        getValueByKeyword(row, [
          "marca",
          "brand",
          "fornitore",
          "produttore"
        ])
      ).trim();

      /*
        PREZZO:
        prima cerca nomi precisi,
        poi cerca qualsiasi colonna che contiene prezzo/listino/vendita.
      */

      let prezzoRaw = getValue(row, [
        "prezzo",
        "Prezzo",
        "PREZZO",
        "prezzo vendita",
        "Prezzo vendita",
        "Prezzo Vendita",
        "PREZZO VENDITA",
        "prezzo di vendita",
        "Prezzo di vendita",
        "Prezzo Di Vendita",
        "prezzo ivato",
        "Prezzo ivato",
        "Prezzo Ivato",
        "prezzo lordo",
        "Prezzo lordo",
        "Prezzo Lordo",
        "prezzo netto",
        "Prezzo netto",
        "Prezzo Netto",
        "listino",
        "Listino",
        "LISTINO",
        "Listino 1",
        "Prezzo Listino",
        "Prezzo listino",
        "Prezzo pubblico",
        "Prezzo Pubblico",
        "Vendita"
      ]);

      if (!prezzoRaw) {
        prezzoRaw = getValueByKeyword(row, [
          "prezzo vendita",
          "prezzo",
          "listino",
          "vendita",
          "ivato",
          "lordo"
        ]);
      }

      const prezzo = parsePrice(prezzoRaw);

      const prezzoVecchio = 0;

      /*
        QUANTITÀ:
        se non la trova o è 0, mette 999.
      */

      let quantitaRaw = getValue(row, [
        "quantita",
        "Quantita",
        "Quantità",
        "quantità",
        "QTA",
        "qta",
        "Q.tà",
        "giacenza",
        "Giacenza",
        "GIACENZA",
        "esistenza",
        "Esistenza",
        "ESISTENZA",
        "disponibilita",
        "Disponibilità",
        "disponibilità",
        "Disponibilita",
        "Disponibile",
        "Qta disponibile",
        "Q.tà disponibile",
        "Qta",
        "Qtà"
      ]);

      if (!quantitaRaw) {
        quantitaRaw = getValueByKeyword(row, [
          "giacenza",
          "esistenza",
          "dispon",
          "quant",
          "qta",
          "qtà"
        ]);
      }

      const quantita = parseQuantity(quantitaRaw);

      let immagineOriginale = String(
        getValue(row, [
          "immagine",
          "Immagine",
          "IMMAGINE",
          "foto",
          "Foto",
          "FOTO",
          "URL immagine",
          "Url immagine",
          "url immagine",
          "image",
          "Image",
          "IMAGE",
          "Percorso immagine",
          "percorso immagine",
          "Percorso Immagine",
          "Allegato",
          "allegato",
          "Allegati",
          "allegati",
          "Foto articolo",
          "Foto Articolo",
          "Immagine articolo",
          "Immagine Articolo"
        ]) ||
        getValueByKeyword(row, [
          "immagine",
          "foto",
          "allegato",
          "image"
        ])
      ).trim();

      let immagine = normalizeImagePath(immagineOriginale);

      if (!immagine) {
        immagine = findImageByCode(codice);
      }

      const slugBase = `${nome}-${codice}`;
      let slug = createSlug(slugBase);

      if (!slug) {
        slug = `prodotto-${i + 1}-${Date.now()}`;
      }

      const productData = {
        nome,
        slug,
        codice,
        categoria,
        marca,
        descrizione,
        prezzo,
        prezzoVecchio,
        quantita,
        immagine,
        disponibile: true,
        inEvidenza: false
      };

      const existingProduct = await Product.findOne({
        $or: [
          { slug: productData.slug },
          { codice: productData.codice }
        ]
      });

      if (existingProduct) {
        await Product.findByIdAndUpdate(existingProduct._id, productData, {
          new: true,
          runValidators: true
        });

        updated++;
      } else {
        await Product.create(productData);
        created++;
      }
    }

    console.log("Import completato");
    console.log("Creati:", created);
    console.log("Aggiornati:", updated);
    console.log("Saltati:", skipped);

    process.exit();
  } catch (error) {
    console.error("Errore import Excel:", error);
    process.exit(1);
  }
}

importProducts();