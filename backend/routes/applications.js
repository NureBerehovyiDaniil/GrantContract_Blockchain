// backend/routes/applications.js
const express = require("express");
const router = express.Router();
require("dotenv").config();

const {
  submitApplication,
  setMLScore,
  vote,
  getApplicationById,
  getAllApplications,
} = require("../services/blockchainService");

const {
  getMLScoreForFeatures,
  detectAnomalies,
  healthCheck,
} = require("../services/mlService");

// ---------------------------------------------------
// 1. Отримати всі заявки
// GET /applications/
// ---------------------------------------------------
router.get("/", async (req, res) => {
  try {
    const list = await getAllApplications();
    res.json(list);
  } catch (err) {
    console.error("[applications] GET / error:", err);
    res.status(500).json({ error: "Failed to fetch applications" });
  }
});

// ---------------------------------------------------
// 2. Подати заявку
// POST /applications/submit
// body: { metadataHash: string }
// ---------------------------------------------------
router.post("/submit", async (req, res) => {
  try {
    const { metadataHash } = req.body;

    if (!metadataHash || !metadataHash.trim()) {
      return res
        .status(400)
        .json({ error: "metadataHash is required and cannot be empty" });
    }

    const result = await submitApplication(metadataHash.trim());

    res.json({
      message: "Application submitted",
      txHash: result.txHash,
      applicationId: result.applicationId, // якщо в blockchainService повертаємо id
    });
  } catch (err) {
    console.error("[applications] /submit error:", err);
    res.status(500).json({ error: "Submit failed" });
  }
});

// ---------------------------------------------------
// 3. ML-score заявки
// POST /applications/ml-score
// body: { applicationId, features }
// ---------------------------------------------------
router.post("/ml-score", async (req, res) => {
  try {
    const { applicationId, features } = req.body;

    if (!applicationId) {
      return res.status(400).json({ error: "applicationId is required" });
    }

    if (!features || typeof features !== "object") {
      return res
        .status(400)
        .json({ error: "features object is required for ML scoring" });
    }

    // 0) Перевіряємо, що заявка існує
    try {
      const app = await getApplicationById(Number(applicationId));
      if (!app || !app.id) {
        return res
          .status(404)
          .json({ error: "Application not found for ML scoring" });
      }
    } catch (e) {
      console.error("[applications] /ml-score getApplicationById error:", e);
      return res
        .status(500)
        .json({ error: "Failed to fetch application before ML scoring" });
    }

    // 1) Викликаємо ML-модуль
    const mlScore = await getMLScoreForFeatures(features);

    // 2) Запис у блокчейн
    try {
      const result = await setMLScore(applicationId, mlScore);

      return res.json({
        message: "ML score set",
        applicationId,
        mlScore,
        txHash: result.txHash,
      });
    } catch (chainErr) {
      console.error(
        "[applications] /ml-score blockchain setMLScore error:",
        chainErr
      );
      return res.status(500).json({
        error: "Blockchain setMLScore failed",
        details: chainErr.message || String(chainErr),
      });
    }
  } catch (err) {
    console.error("[applications] POST /ml-score error:", err);
    return res.status(500).json({ error: "ML scoring failed" });
  }
});

// ---------------------------------------------------
// 4. Голосування експерта / адміна
// POST /applications/vote
// body: { applicationId: number, decision: boolean }
// ---------------------------------------------------
router.post("/vote", async (req, res) => {
  try {
    const { applicationId, decision } = req.body;

    if (applicationId === undefined || applicationId === null) {
      return res.status(400).json({ error: "applicationId is required" });
    }
    if (typeof decision === "undefined") {
      return res
        .status(400)
        .json({ error: "decision is required (true/false)" });
    }

    const result = await vote(applicationId, decision);

    res.json({
      message: "Vote recorded",
      applicationId,
      decision,
      txHash: result.txHash,
    });
  } catch (err) {
    console.error("[applications] /vote error:", err);
    res.status(500).json({ error: "Vote failed" });
  }
});

// ---------------------------------------------------
// 5. Перевірка стану ML-сервісу
// GET /applications/ml-health/status
// ---------------------------------------------------
router.get("/ml-health/status", async (req, res) => {
  try {
    const status = await healthCheck();
    res.json(status);
  } catch (err) {
    console.error("[applications] /ml-health error:", err);
    res.status(500).json({ error: "ML health check failed" });
  }
});

// ---------------------------------------------------
// 6. Виявлення аномалій
// POST /applications/anomalies
// body: { data: [...] } // наприклад транзакції
// ---------------------------------------------------
router.post("/anomalies", async (req, res) => {
  try {
    const { data } = req.body;

    if (!data) {
      return res.status(400).json({ error: "data is required" });
    }

    const result = await detectAnomalies(data);

    res.json({
      message: "Anomaly detection completed",
      anomalies: result.anomalies,
    });
  } catch (err) {
    console.error("[applications] /anomalies error:", err);
    res.status(500).json({ error: "Anomaly detection failed" });
  }
});

// ---------------------------------------------------
// 7. Отримати одну заявку за ID (id тільки число)
// GET /applications/:id
// ---------------------------------------------------
router.get("/:id(\\d+)", async (req, res) => {
  try {
    const id = Number(req.params.id);

    const app = await getApplicationById(id);

    if (!app || !app.id) {
      return res.status(404).json({ error: "Application not found" });
    }

    res.json(app);
  } catch (err) {
    console.error("[applications] GET /:id error:", err);
    res.status(500).json({ error: "Failed to fetch application" });
  }
});

module.exports = router;
