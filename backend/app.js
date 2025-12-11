// backend/app.js
require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const cors = require("cors");

// Роутери
const applicationsRouter = require("./routes/applications");
const expertsRouter = require("./routes/experts");

// ML-сервіс для health-check
const { healthCheck } = require("./services/mlService");

const app = express();

// ----------------------
// 1. Мідлвари
// ----------------------
app.use(cors());
app.use(bodyParser.json());

// ----------------------
// 2. Health-ендпоінти
// ----------------------

// Загальний статус бекенду
app.get("/", (req, res) => {
    res.json({
        status: "ok",
        service: "grant-backend",
        env: process.env.NODE_ENV || "development"
    });
});

// Стан ML-сервісу (швидка перевірка інтеграції)
app.get("/health/ml", async (req, res) => {
    try {
        const status = await healthCheck();
        res.json({
            status: "ok",
            ml: status
        });
    } catch (err) {
        console.error("[app] /health/ml error:", err);
        res.status(500).json({
            status: "error",
            ml: { status: "down" }
        });
    }
});

// ----------------------
// 3. Основні роутери
// ----------------------

// Робота із заявками
// /applications/submit
// /applications/ml-score
// /applications/vote
// /applications/:id
// /applications/
// /applications/anomalies
// /applications/ml-health/status
app.use("/applications", applicationsRouter);

// Робота з експертами
// /experts/register
// /experts/deactivate
// /experts/
// /experts/:address
// /experts/vote
app.use("/experts", expertsRouter);

// ----------------------
// 4. Обробка 404
// ----------------------
app.use((req, res, next) => {
    res.status(404).json({ error: "Not found" });
});

// ----------------------
// 5. Глобальний обробник помилок
// ----------------------
app.use((err, req, res, next) => {
    console.error("[app] Unhandled error:", err);
    res.status(500).json({ error: "Internal server error" });
});

// ----------------------
// 6. Запуск сервера
// ----------------------
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => {
    console.log(`Backend server running on port ${PORT}`);
});

module.exports = app;
