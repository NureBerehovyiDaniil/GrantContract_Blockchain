// frontend/frontend/src/components/FeaturesForm.jsx
import React, { useState } from "react";
import { API_BASE_URL } from "../main";

// Країни + регіональний ризик (умовно як у реальній системі)
const COUNTRIES = [
  { code: "de", name: "Germany", risk: 0.10 },   // низький ризик
  { code: "pl", name: "Poland", risk: 0.18 },
  { code: "ua", name: "Ukraine", risk: 0.35 },   // вищий ризик
  { code: "us", name: "United States", risk: 0.15 },
  { code: "gb", name: "United Kingdom", risk: 0.12 },
  { code: "ch", name: "Switzerland", risk: 0.07 } // дуже низький
];

// Галузі + їх "якість" (field_score)
const FIELD_SCORES = {
  ai: { label: "AI / Machine Learning", score: 0.9 },
  fintech: { label: "FinTech", score: 0.8 },
  medtech: { label: "MedTech / Healthcare", score: 0.85 },
  social: { label: "Social / Education", score: 0.7 },
};

/**
 * Props:
 *  - applicationId: id заявки в блокчейні (наприклад 1)
 *  - onMlScored?: callback(data) після успішного запису
 */
export default function FeaturesForm({ applicationId, onMlScored }) {
  const [budget, setBudget] = useState(100000);
  const [teamExperience, setTeamExperience] = useState(3);
  const [durationMonths, setDurationMonths] = useState(12);
  const [previousGrants, setPreviousGrants] = useState(0);
  const [field, setField] = useState("ai");
  const [countryCode, setCountryCode] = useState("de");

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [lastScore, setLastScore] = useState(null);

  const currentCountry =
    COUNTRIES.find((c) => c.code === countryCode) || COUNTRIES[0];
  const fieldScore = FIELD_SCORES[field].score;
  const regionRisk = currentCountry.risk;

  // Те, що реально полетить в ML / контракт
  const features = {
    budget: Number(budget),
    team_experience: Number(teamExperience),
    duration_months: Number(durationMonths),
    previous_grants: Number(previousGrants),
    field_score: fieldScore,
    region_risk: regionRisk,
  };

  async function handleSubmit(e) {
    e.preventDefault();

    if (!applicationId) {
      setError("Спочатку створіть/оберіть заявку (applicationId).");
      return;
    }

    setLoading(true);
    setError("");
    try {
      const res = await fetch(`${API_BASE_URL}/applications/ml-score`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          applicationId,
          features,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || data.details || "ML scoring failed");
      }

      setLastScore(data.mlScore);
      if (onMlScored) onMlScored(data);
    } catch (err) {
      console.error("[FeaturesForm] ML score error:", err);
      setError(err.message || "ML scoring failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <form className="card" onSubmit={handleSubmit}>
      <h2 style={{ marginTop: 0, marginBottom: "0.75rem" }}>ML risk features</h2>

      <label className="field">
        <span>Budget (EUR)</span>
        <input
          type="number"
          min="0"
          value={budget}
          onChange={(e) => setBudget(e.target.value)}
        />
      </label>

      <label className="field">
        <span>Team experience (years)</span>
        <input
          type="number"
          min="0"
          max="40"
          value={teamExperience}
          onChange={(e) => setTeamExperience(e.target.value)}
        />
      </label>

      <label className="field">
        <span>Project duration (months)</span>
        <input
          type="number"
          min="1"
          max="60"
          value={durationMonths}
          onChange={(e) => setDurationMonths(e.target.value)}
        />
      </label>

      <label className="field">
        <span>Previous grants (count)</span>
        <input
          type="number"
          min="0"
          max="20"
          value={previousGrants}
          onChange={(e) => setPreviousGrants(e.target.value)}
        />
      </label>

      <label className="field">
        <span>Field</span>
        <select value={field} onChange={(e) => setField(e.target.value)}>
          {Object.entries(FIELD_SCORES).map(([key, cfg]) => (
            <option key={key} value={key}>
              {cfg.label}
            </option>
          ))}
        </select>
        <small>field_score = {fieldScore}</small>
      </label>

      <label className="field">
        <span>Country / Region</span>
        <select
          value={countryCode}
          onChange={(e) => setCountryCode(e.target.value)}
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.name}
            </option>
          ))}
        </select>
        <div className="hint">
          Selected country: <strong>{currentCountry.name}</strong>
          <br />
          region_risk = <strong>{regionRisk}</strong>
        </div>
      </label>

      <div className="preview-box">
        <strong>Features that will be sent to ML:</strong>
        <pre>{JSON.stringify(features, null, 2)}</pre>
      </div>

      {error && <div className="error">{error}</div>}
      {lastScore !== null && !error && (
        <div className="success">
          Last ML score written to blockchain: <strong>{lastScore}</strong>
        </div>
      )}

      <button type="submit" disabled={loading} className="button">
        {loading ? "Scoring..." : "Calculate ML score & save"}
      </button>
    </form>
  );
}
