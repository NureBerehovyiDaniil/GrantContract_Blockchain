// backend/services/mlService.js
require("dotenv").config();
const axios = require("axios");

// ---------------------------
// Налаштування ML API клієнта
// ---------------------------

/**
 * ML_API_URL задає базову адресу Python-сервісу.
 * Наприклад:
 *   ML_API_URL=http://localhost:8000
 *
 * Очікується, що на ньому є ендпоінти:
 *  - POST /predict  -> { score: float, ... } або { risk_score: float, ... }
 *  - POST /anomaly  -> { anomalies: [...], ... }  (опційно)
 *  - GET  /health   -> { status: "ok" }           (опційно)
 */
const ML_API_URL = process.env.ML_API_URL || "http://localhost:8000";

const mlClient = axios.create({
  baseURL: ML_API_URL,
  timeout: 8000,
});

// ---------------------------
// Основні функції сервісу
// ---------------------------

/**
 * Основна функція: отримати ML-оцінку для заявки.
 *
 * Її викликає маршрут /applications/ml-score.
 *
 * @param {Object} features - вхідні фічі, які очікує Python-модель.
 *     Наприклад:
 *     {
 *       budget: 100000,
 *       team_experience: 5,
 *       duration_months: 12,
 *       previous_grants: 2,
 *       field_score: 0.8,
 *       region_risk: 0.2
 *     }
 *
 * FastAPI /predict може повертати:
 *   { "score": 72.3, ... } або
 *   { "risk_score": 0.72, ... } або
 *   { "probability": 0.72, ... }
 *
 * Ми:
 *   1) знаходимо сире значення (score / risk_score / probability)
 *   2) нормалізуємо в integer 0–100 (або до 1000 для контракта)
 */
async function getMLScoreForFeatures(features) {
  try {
    const response = await mlClient.post("/predict", { features });
    const data = response.data || {};

    // 1. Витягуємо сирий скор з кількох можливих полів
    let raw = undefined;

    if (typeof data.score !== "undefined") {
      raw = Number(data.score);
    } else if (typeof data.risk_score !== "undefined") {
      raw = Number(data.risk_score);
    } else if (typeof data.probability !== "undefined") {
      raw = Number(data.probability);
    }

    if (!Number.isFinite(raw)) {
      throw new Error(
        `ML API response does not contain a numeric 'score' / 'risk_score' / 'probability': ${JSON.stringify(
          data
        )}`
      );
    }

    // 2. Нормалізація:
    //    - якщо сире значення між 0 та 1 -> вважаємо ймовірністю -> множимо на 100
    //    - інакше вважаємо, що це вже діапазон 0–100 (або близько того) і просто округляємо
    let normalized;
    if (raw >= 0 && raw <= 1) {
      normalized = Math.round(raw * 100);
    } else {
      normalized = Math.round(raw);
    }

    // 3. Обмежуємо від 0 до 1000 (у контракті ми допускаємо <= 1000)
    if (normalized < 0) normalized = 0;
    if (normalized > 1000) normalized = 1000;

    console.log(
      `[mlService] ML raw score=${raw}, normalized=${normalized}, full response=`,
      data
    );

    return normalized;
  } catch (err) {
    console.error(
      "[mlService] getMLScoreForFeatures error:",
      err.response?.data || err.message || err
    );
    throw new Error("ML scoring failed");
  }
}

/**
 * Обгортка над getMLScoreForFeatures — якщо десь у коді
 * ще використовується стара назва getRiskScore.
 */
async function getRiskScore(features) {
  const score = await getMLScoreForFeatures(features);
  return {
    score,
  };
}

/**
 * Виявлення аномалій (наприклад, у транзакціях).
 *
 * Очікуваний Python endpoint:
 *    POST /anomaly
 *    body: { "data": [...] }
 *    response: { "anomalies": [...], ... }
 */
async function detectAnomalies(data) {
  try {
    const response = await mlClient.post("/anomaly", { data });

    if (!response.data || typeof response.data.anomalies === "undefined") {
      throw new Error("ML API response does not contain 'anomalies'");
    }

    return {
      anomalies: response.data.anomalies,
      raw: response.data,
    };
  } catch (err) {
    console.error("[mlService] detectAnomalies error:", err.message || err);
    throw new Error("Failed to detect anomalies via ML service");
  }
}

/**
 * Перевірка, що ML API працює.
 *
 * Очікуваний Python endpoint:
 *    GET /health -> { status: "ok" }
 */
async function healthCheck() {
  try {
    const response = await mlClient.get("/health");
    return response.data || { status: "unknown" };
  } catch (err) {
    console.error("[mlService] healthCheck error:", err.message || err);
    return { status: "down", error: err.message || String(err) };
  }
}

// ---------------------------
// Експорт сервісу
// ---------------------------

module.exports = {
  getMLScoreForFeatures,
  getRiskScore,
  detectAnomalies,
  healthCheck,
};
