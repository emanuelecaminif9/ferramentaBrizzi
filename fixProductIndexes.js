require("dotenv").config();

const mongoose = require("mongoose");

async function fixIndexes() {
  try {
    await mongoose.connect(process.env.MONGO_URI);

    console.log("Database collegato:", mongoose.connection.name);

    const collection = mongoose.connection.collection("products");

    const indexes = await collection.indexes();

    console.log("Indici attuali:");
    console.log(indexes);

    const hasCodiceIndex = indexes.some((index) => {
      return index.name === "codice_1";
    });

    if (hasCodiceIndex) {
      await collection.dropIndex("codice_1");
      console.log("Indice codice_1 eliminato");
    } else {
      console.log("Indice codice_1 non presente");
    }

    process.exit();
  } catch (error) {
    console.error("Errore fix indici:", error);
    process.exit(1);
  }
}

fixIndexes();