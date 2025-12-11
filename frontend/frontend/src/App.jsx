// src/App.jsx
import React, { useEffect, useState } from "react";
import { API_BASE_URL } from "./main";
import FeaturesForm from "./components/FeaturesForm";

function App() {
  const [backendStatus, setBackendStatus] = useState("checking...");
  const [applications, setApplications] = useState([]);
  const [isLoadingApps, setIsLoadingApps] = useState(false);
  const [loadError, setLoadError] = useState(null);

  const [metadataHash, setMetadataHash] = useState("");
  const [submitState, setSubmitState] = useState({ status: "idle", message: "" });

  const [selectedAppId, setSelectedAppId] = useState(null);

  // ---------- 1. Перевірка бекенду ----------
  useEffect(() => {
    async function checkBackend() {
      try {
        const res = await fetch(`${API_BASE_URL}/`);
        if (!res.ok) {
          throw new Error(`HTTP ${res.status}`);
        }
        const data = await res.json();
        setBackendStatus(`OK: ${data.status || "backend online"}`);
      } catch (err) {
        console.error("Backend health error:", err);
        setBackendStatus("❌ не вдалося підключитись до backend (дивись консоль)");
      }
    }

    checkBackend();
  }, []);

  // ---------- 2. Завантажити заявки з блокчейну ----------
  async function loadApplications() {
    setIsLoadingApps(true);
    setLoadError(null);
    try {
      const res = await fetch(`${API_BASE_URL}/applications`);
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = await res.json();

      const list = Array.isArray(data) ? data : [];
      setApplications(list);
      console.log("Applications from backend:", list);

      // якщо немає вибраної заявки або вона зникла — вибрати першу
      if (list.length > 0) {
        const exists = list.some((a) => a.id === selectedAppId);
        if (!exists) {
          setSelectedAppId(list[0].id);
        }
      } else {
        setSelectedAppId(null);
      }
    } catch (err) {
      console.error("Load applications error:", err);
      setLoadError("Не вдалося завантажити заявки");
    } finally {
      setIsLoadingApps(false);
    }
  }

  useEffect(() => {
    loadApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ---------- 3. Сабміт заявки ----------
  async function handleSubmit(e) {
    e.preventDefault();
    if (!metadataHash.trim()) {
      setSubmitState({
        status: "error",
        message: "Введи metadataHash (наприклад ipfs://... або будь-який текст)",
      });
      return;
    }

    setSubmitState({ status: "loading", message: "Відправляємо транзакцію..." });

    try {
      const res = await fetch(`${API_BASE_URL}/applications/submit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ metadataHash }),
      });

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `HTTP ${res.status}`);
      }

      const data = await res.json();
      setSubmitState({
        status: "success",
        message: `Заявку подано! txHash: ${data.txHash}`,
      });

      setMetadataHash("");
      // Після успіху — оновити список заявок
      await loadApplications();
    } catch (err) {
      console.error("Submit error:", err);
      setSubmitState({
        status: "error",
        message: `Помилка при відправці заявки: ${err.message}`,
      });
    }
  }

  // ---------- Допоміжна функція для статусу заявки ----------
  function renderStatus(status) {
    switch (status) {
      case 0:
        return "Submitted";
      case 1:
        return "MLScored";
      case 2:
        return "Approved";
      case 3:
        return "Rejected";
      default:
        return String(status);
    }
  }

  const selectedApplication =
    applications.find((a) => a.id === selectedAppId) || null;

  return (
    <div style={{ maxWidth: "960px", margin: "0 auto", padding: "2rem 1.5rem" }}>
      <header style={{ marginBottom: "1.5rem" }}>
        <h1 style={{ margin: 0, fontSize: "1.8rem" }}>
          🧪 Grant dApp: ML + Blockchain
        </h1>
        <p style={{ marginTop: "0.5rem", color: "#9ca3af", fontSize: "0.95rem" }}>
          Лабораторна: інтеграція смарт-контракту, ML-сервісу та фронтенду.
        </p>
      </header>

      {/* Блок стану бекенду */}
      <section
        style={{
          marginBottom: "1.5rem",
          padding: "0.75rem 1rem",
          borderRadius: "0.75rem",
          background: "#020617",
          border: "1px solid #1e293b",
          fontSize: "0.95rem",
        }}
      >
        <strong>Backend статус:</strong> {backendStatus}
        <br />
        <span style={{ fontSize: "0.85rem", color: "#6b7280" }}>
          Переконайся, що запущені: <code>hardhat node</code>,{" "}
          <code>backend</code> та <code>ml_module</code>.
        </span>
      </section>

      {/* Верхній блок: форма + список поруч */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "minmax(0, 1.1fr) minmax(0, 1.2fr)",
          gap: "1.25rem",
          alignItems: "flex-start",
          marginBottom: "2rem",
        }}
      >
        {/* Форма подачі заявки */}
        <section
          style={{
            padding: "1rem 1.25rem",
            borderRadius: "0.75rem",
            background: "#020617",
            border: "1px solid #1e293b",
          }}
        >
          <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>Подати нову заявку</h2>
          <form onSubmit={handleSubmit}>
            <div style={{ marginBottom: "0.75rem" }}>
              <label
                htmlFor="metadataHash"
                style={{ display: "block", marginBottom: "0.25rem" }}
              >
                Metadata / IPFS Hash
              </label>
              <input
                id="metadataHash"
                type="text"
                placeholder="ipfs://... або довільний опис"
                value={metadataHash}
                onChange={(e) => setMetadataHash(e.target.value)}
                style={{
                  width: "100%",
                  padding: "0.45rem 0.6rem",
                  borderRadius: "0.5rem",
                  border: "1px solid #1f2937",
                  background: "#020617",
                  color: "#e5e7eb",
                }}
              />
            </div>
            <button
              type="submit"
              disabled={submitState.status === "loading"}
              style={{
                background: "#2563eb",
                color: "white",
                paddingInline: "1.25rem",
                paddingBlock: "0.45rem",
                borderRadius: "999px",
                border: "none",
                cursor: "pointer",
              }}
            >
              {submitState.status === "loading"
                ? "Відправляємо..."
                : "Подати заявку"}
            </button>
          </form>

          {submitState.status !== "idle" && (
            <p
              style={{
                marginTop: "0.75rem",
                fontSize: "0.9rem",
                color:
                  submitState.status === "success"
                    ? "#4ade80"
                    : submitState.status === "error"
                    ? "#f97373"
                    : "#e5e7eb",
              }}
            >
              {submitState.message}
            </p>
          )}
        </section>

        {/* Список заявок */}
        <section
          style={{
            padding: "1rem 1.25rem",
            borderRadius: "0.75rem",
            background: "#020617",
            border: "1px solid #1e293b",
          }}
        >
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              gap: "1rem",
              alignItems: "center",
            }}
          >
            <h2 style={{ margin: 0, fontSize: "1.2rem" }}>Заявки в блокчейні</h2>
            <button
              type="button"
              onClick={loadApplications}
              disabled={isLoadingApps}
              style={{
                background: "#1d4ed8",
                color: "white",
                paddingInline: "0.9rem",
                paddingBlock: "0.35rem",
                borderRadius: "999px",
                border: "none",
                cursor: "pointer",
                fontSize: "0.9rem",
              }}
            >
              {isLoadingApps ? "Оновлюємо..." : "Оновити"}
            </button>
          </div>

          {loadError && (
            <p
              style={{
                color: "#f97373",
                fontSize: "0.9rem",
                marginTop: "0.5rem",
              }}
            >
              {loadError}
            </p>
          )}

          {!loadError && applications.length === 0 && !isLoadingApps && (
            <p
              style={{
                marginTop: "0.75rem",
                fontSize: "0.9rem",
                color: "#9ca3af",
              }}
            >
              Поки що немає жодної заявки. Спробуй подати нову ліворуч.
            </p>
          )}

          <div style={{ marginTop: "0.75rem", display: "grid", gap: "0.75rem" }}>
            {applications.map((app) => {
              const isSelected = app.id === selectedAppId;
              const scoreText =
                app.mlScore !== undefined && app.mlScore !== null
                  ? app.mlScore.toString()
                  : "—";

              return (
                <button
                  key={app.id}
                  type="button"
                  onClick={() => setSelectedAppId(app.id)}
                  style={{
                    textAlign: "left",
                    padding: "0.75rem 0.9rem",
                    borderRadius: "0.75rem",
                    background: isSelected ? "#030712" : "#020617",
                    border: isSelected
                      ? "1px solid #2563eb"
                      : "1px solid #111827",
                    cursor: "pointer",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: "0.5rem",
                      marginBottom: "0.5rem",
                    }}
                  >
                    <div>
                      <strong>Заявка #{app.id}</strong>
                      <div style={{ fontSize: "0.8rem", color: "#9ca3af" }}>
                        Applicant: {app.applicant}
                      </div>
                    </div>
                    <span
                      style={{
                        fontSize: "0.8rem",
                        padding: "0.15rem 0.5rem",
                        borderRadius: "999px",
                        background: "#111827",
                        border: "1px solid #1f2937",
                      }}
                    >
                      {renderStatus(app.status)}
                    </span>
                  </div>

                  <div
                    style={{
                      fontSize: "0.85rem",
                      marginBottom: "0.25rem",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                  >
                    <span style={{ color: "#9ca3af" }}>Metadata:</span>{" "}
                    <code>{app.metadataHash}</code>
                  </div>

                  <div style={{fontSize: "0.85rem"}}>
                    <span style={{color: "#9ca3af"}}>ML Score:</span>{" "}
                    <strong>{scoreText}</strong>
                    <span
                        style={{
                          color: "#facc15",        // яскраво-жовтий
                          fontWeight: 700,
                          padding: "0 0.25rem",
                        }}
                    >
                    {scoreText}
                    </span>

                  </div>
                </button>
              );
            })}
          </div>
        </section>
      </div>

      {/* Форма ML-фіч для вибраної заявки */}
      <section
        style={{
          padding: "1rem 1.25rem",
          borderRadius: "0.75rem",
          background: "#020617",
          border: "1px solid #1e293b",
        }}
      >
        <h2 style={{ marginTop: 0, fontSize: "1.2rem" }}>
          ML-оцінка ризику для заявки
        </h2>
        {selectedApplication ? (
          <>
            <p
              style={{
                fontSize: "0.9rem",
                color: "#9ca3af",
                marginBottom: "0.75rem",
              }}
            >
              Активна заявка: <strong>#{selectedApplication.id}</strong> <br />
              Applicant: <code>{selectedApplication.applicant}</code> <br />
              Metadata: <code>{selectedApplication.metadataHash}</code>
            </p>

            <FeaturesForm
              applicationId={selectedApplication.id}
              onMlScored={(data) => {
                // 1) одразу локально оновлюємо список
                setApplications((prev) =>
                  prev.map((app) =>
                    app.id === selectedAppId
                      ? { ...app, mlScore: data.mlScore }
                      : app
                  )
                );
                // 2) додатково підтягуємо з бекенду, щоб бути в sync із контрактом
                loadApplications();
              }}
            />
          </>
        ) : (
          <p style={{ fontSize: "0.9rem", color: "#9ca3af" }}>
            Спочатку подай хоча б одну заявку, щоб обрати її для ML-оцінки.
          </p>
        )}
      </section>
    </div>
  );
}

export default App;
