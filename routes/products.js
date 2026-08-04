const express = require("express");
const Product = require("../models/Product");
const protectAdmin = require("../middleware/protectAdmin");

const multer = require("multer");
const csv = require("csv-parser");
const fs = require("fs");
const path = require("path");

const router = express.Router();

const upload = multer({
  dest: "uploads/"
});

function toBoolean(value) {
  if (value === true) return true;
  if (!value) return false;

  const normalized = String(value).toLowerCase().trim();

  return (
    normalized === "true" ||
    normalized === "si" ||
    normalized === "sì" ||
    normalized === "1" ||
    normalized === "yes"
  );
}

function toNumber(value, fallback = 0) {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }

  const normalized = String(value)
    .replace("€", "")
    .replace(/\s/g, "")
    .replace(",", ".");

  const number = Number(normalized);

  return Number.isNaN(number) ? fallback : number;
}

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
    .replace(/^-+|-+$/g, "");
}

/*
  GET /api/products
*/

router.get("/", async (req, res) => {
  try {
    const {
      search,
      categoria,
      maxPrice,
      disponibile,
      sort,
      page = 1,
      limit = 24
    } = req.query;

    const query = {};

    if (search && String(search).trim() !== "") {
      const cleanSearch = String(search).trim();

      query.$or = [
        { nome: { $regex: cleanSearch, $options: "i" } },
        { codice: { $regex: cleanSearch, $options: "i" } },
        { marca: { $regex: cleanSearch, $options: "i" } },
        { categoria: { $regex: cleanSearch, $options: "i" } },
        { descrizione: { $regex: cleanSearch, $options: "i" } }
      ];
    }

    if (
      categoria &&
      categoria !== "" &&
      categoria !== "Tutte" &&
      categoria !== "Tutte le categorie"
    ) {
      query.categoria = categoria;
    }

    if (maxPrice) {
      query.prezzo = {
        $lte: Number(maxPrice)
      };
    }

    if (disponibile === "true") {
      query.disponibile = true;
      query.quantita = {
        $gt: 0
      };
    }

    let sortOption = {
      createdAt: -1
    };

    if (sort === "price-asc") {
      sortOption = {
        prezzo: 1
      };
    }

    if (sort === "price-desc") {
      sortOption = {
        prezzo: -1
      };
    }

    if (sort === "name-asc") {
      sortOption = {
        nome: 1
      };
    }

    if (sort === "name-desc") {
      sortOption = {
        nome: -1
      };
    }

    const pageNumber = Math.max(Number(page) || 1, 1);
    const limitNumber = Math.min(Math.max(Number(limit) || 24, 1), 100);
    const skip = (pageNumber - 1) * limitNumber;

    const totalProducts = await Product.countDocuments(query);

    const products = await Product.find(query)
      .sort(sortOption)
      .skip(skip)
      .limit(limitNumber);

    return res.json({
      products,
      total: totalProducts,
      totalProducts,
      page: pageNumber,
      currentPage: pageNumber,
      totalPages: Math.ceil(totalProducts / limitNumber)
    });

  } catch (error) {
    console.error("Errore GET /api/products:", error);

    return res.status(500).json({
      message: "Errore nel caricamento dei prodotti",
      error: error.message
    });
  }
});

/*
  GET /api/products/categories
  Deve stare PRIMA di /:slug
*/

router.get("/categories", async (req, res) => {
  try {
    const categories = await Product.distinct("categoria");

    const cleanCategories = categories
      .filter((category) => {
        return category && String(category).trim() !== "";
      })
      .map((category) => {
        return String(category).trim();
      })
      .sort((a, b) => {
        return a.localeCompare(b, "it");
      });

    return res.json({
      categories: cleanCategories
    });

  } catch (error) {
    console.error("Errore GET /api/products/categories:", error);

    return res.status(500).json({
      message: "Errore nel caricamento delle categorie",
      error: error.message
    });
  }
});

/*
  POST /api/products/import
*/

router.post("/import", protectAdmin, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        message: "Nessun file caricato"
      });
    }

    const filePath = path.join(__dirname, "..", req.file.path);
    const products = [];

    fs.createReadStream(filePath)
      .pipe(csv())
      .on("data", (row) => {
        const codice = row.codice?.trim();
        const nome = row.nome?.trim();

        if (!codice || !nome) {
          return;
        }

        const slug = row.slug?.trim() || createSlug(`${nome}-${codice}`);

        products.push({
          codice,
          nome,
          slug,
          categoria: row.categoria?.trim() || "Altro",
          sottocategoria: row.sottocategoria?.trim() || "",
          marca: row.marca?.trim() || "",
          descrizione: row.descrizione?.trim() || "",
          prezzo: toNumber(row.prezzo),
          prezzoVecchio: row.prezzoVecchio
            ? toNumber(row.prezzoVecchio)
            : 0,
          quantita: toNumber(row.quantita, 999),
          disponibile: row.disponibile ? toBoolean(row.disponibile) : true,
          spedibile: row.spedibile ? toBoolean(row.spedibile) : true,
          peso: toNumber(row.peso),
          immagine: row.immagine?.trim() || "",
          inEvidenza: toBoolean(row.inEvidenza)
        });
      })
      .on("end", async () => {
        try {
          let inserted = 0;
          let updated = 0;
          let errors = 0;

          for (const product of products) {
            try {
              const existingProduct = await Product.findOne({
                codice: product.codice
              });

              if (existingProduct) {
                await Product.findByIdAndUpdate(
                  existingProduct._id,
                  product,
                  {
                    new: true,
                    runValidators: true
                  }
                );

                updated++;
              } else {
                await Product.create(product);
                inserted++;
              }
            } catch (error) {
              console.error(
                "Errore prodotto CSV:",
                product.codice,
                error.message
              );

              errors++;
            }
          }

          fs.unlinkSync(filePath);

          return res.json({
            message: "Import completato",
            totalRows: products.length,
            inserted,
            updated,
            errors
          });
        } catch (error) {
          console.error("Errore import prodotti:", error);

          return res.status(500).json({
            message: "Errore durante l'import dei prodotti",
            error: error.message
          });
        }
      })
      .on("error", (error) => {
        console.error("Errore lettura CSV:", error);

        return res.status(500).json({
          message: "Errore nella lettura del file CSV",
          error: error.message
        });
      });

  } catch (error) {
    console.error("Errore upload CSV:", error);

    return res.status(500).json({
      message: "Errore durante il caricamento del file",
      error: error.message
    });
  }
});

/*
  GET /api/products/:slug
*/

router.get("/:slug", async (req, res) => {
  try {
    const product = await Product.findOne({
      slug: req.params.slug
    });

    if (!product) {
      return res.status(404).json({
        message: "Prodotto non trovato"
      });
    }

    return res.json(product);

  } catch (error) {
    console.error("Errore GET /api/products/:slug:", error);

    return res.status(500).json({
      message: "Errore nel caricamento del prodotto",
      error: error.message
    });
  }
});

/*
  POST /api/products
*/

router.post("/", protectAdmin, async (req, res) => {
  try {
    const body = req.body;

    if (!body.slug && body.nome) {
      body.slug = createSlug(`${body.nome}-${body.codice || Date.now()}`);
    }

    if (body.disponibile === undefined) {
      body.disponibile = true;
    }

    if (body.quantita === undefined || body.quantita === "") {
      body.quantita = 999;
    }

    const product = await Product.create(body);

    return res.status(201).json(product);

  } catch (error) {
    console.error("Errore POST /api/products:", error);

    return res.status(500).json({
      message: "Errore nella creazione del prodotto",
      error: error.message
    });
  }
});

/*
  PUT /api/products/:id
*/

router.put("/:id", protectAdmin, async (req, res) => {
  try {
    const body = req.body;

    if (!body.slug && body.nome) {
      body.slug = createSlug(`${body.nome}-${body.codice || Date.now()}`);
    }

    const product = await Product.findByIdAndUpdate(
      req.params.id,
      body,
      {
        new: true,
        runValidators: true
      }
    );

    if (!product) {
      return res.status(404).json({
        message: "Prodotto non trovato"
      });
    }

    return res.json(product);

  } catch (error) {
    console.error("Errore PUT /api/products/:id:", error);

    return res.status(500).json({
      message: "Errore nella modifica del prodotto",
      error: error.message
    });
  }
});

/*
  DELETE /api/products/:id
*/

router.delete("/:id", protectAdmin, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({
        message: "Prodotto non trovato"
      });
    }

    return res.json({
      message: "Prodotto eliminato correttamente"
    });

  } catch (error) {
    console.error("Errore DELETE /api/products/:id:", error);

    return res.status(500).json({
      message: "Errore nell'eliminazione del prodotto",
      error: error.message
    });
  }
});

module.exports = router;