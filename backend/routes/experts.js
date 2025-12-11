// backend/routes/experts.js
const express = require("express");
const router = express.Router();

const {
  addExpert,
  deactivateExpert,
  getExpert,
  getAllExperts,
} = require("../services/blockchainService");

// GET /experts
// Отримати список всіх експертів з блокчейну
router.get("/", async (req, res) => {
  try {
    const experts = await getAllExperts();
    res.json(experts);
  } catch (err) {
    console.error("[GET /experts] Error:", err);
    res.status(500).json({ error: "Failed to fetch experts" });
  }
});

// GET /experts/:address
// Отримати інформацію про конкретного експерта за адресою
router.get("/:address", async (req, res) => {
  try {
    const address = req.params.address;
    const expert = await getExpert(address);

    if (!expert) {
      return res.status(404).json({ error: "Expert not found" });
    }

    res.json(expert);
  } catch (err) {
    console.error("[GET /experts/:address] Error:", err);
    res.status(500).json({ error: "Failed to fetch expert" });
  }
});

// POST /experts
// Зареєструвати / оновити експерта
// body: { address, name, email }
router.post("/", async (req, res) => {
  try {
    const { address, name, email } = req.body;

    if (!address || !name || !email) {
      return res.status(400).json({
        error: "address, name and email are required",
      });
    }

    const result = await addExpert(address, name, email);

    res.json({
      message: "Expert registered/updated",
      address,
      txHash: result.txHash,
    });
  } catch (err) {
    console.error("[POST /experts] Error:", err);
    res.status(500).json({ error: "Failed to add expert" });
  }
});

// POST /experts/:address/deactivate
// Деактивувати експерта
router.post("/:address/deactivate", async (req, res) => {
  try {
    const address = req.params.address;

    const result = await deactivateExpert(address);

    res.json({
      message: "Expert deactivated",
      address,
      txHash: result.txHash,
    });
  } catch (err) {
    console.error("[POST /experts/:address/deactivate] Error:", err);
    res.status(500).json({ error: "Failed to deactivate expert" });
  }
});

module.exports = router;
