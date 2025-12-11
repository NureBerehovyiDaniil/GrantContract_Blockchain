# ml_module/src/predict_risk.py
"""
Утиліта для локального прогнозування ризику заявки на грант.

Може використовуватися:
- як модуль з функцією predict_risk_for_features(...)
- або як CLI-скрипт:
    python -m ml_module.src.predict_risk
    python -m ml_module.src.predict_risk ml_module/data/applications.csv
"""

import os
import sys
from typing import Any, Dict, List, Union

import joblib
import numpy as np
import pandas as pd

from ml_module.src.utils import MODELS_DIR, log_info, log_warn

RF_CLASSIFIER_PATH = os.path.join(MODELS_DIR, "rf_classifier.pkl")
BOOSTER_MODEL_PATH = os.path.join(MODELS_DIR, "booster_model.pkl")

rf_classifier = None
booster_model = None


def load_models() -> None:
    """Завантажує моделі з диску в глобальні змінні."""
    global rf_classifier, booster_model

    # --- RandomForest ---
    if os.path.exists(RF_CLASSIFIER_PATH):
        try:
            rf_classifier = joblib.load(RF_CLASSIFIER_PATH)
            log_info(f"rf_classifier loaded from {RF_CLASSIFIER_PATH}")
        except Exception as e:
            rf_classifier = None
            log_warn(f"ERROR loading rf_classifier: {e}")
    else:
        log_warn(f"rf_classifier.pkl not found at {RF_CLASSIFIER_PATH}")

    # --- GradientBoosting (опціонально) ---
    if os.path.exists(BOOSTER_MODEL_PATH):
        try:
            booster_model = joblib.load(BOOSTER_MODEL_PATH)
            log_info(f"booster_model loaded from {BOOSTER_MODEL_PATH}")
        except Exception as e:
            booster_model = None
            log_warn(f"ERROR loading booster_model: {e}")
    else:
        log_warn(f"booster_model.pkl not found at {BOOSTER_MODEL_PATH}")


def features_to_dataframe(features: Union[Dict[str, Any], List[float]]) -> pd.DataFrame:
    """
    Перетворює features в DataFrame з 1 рядком.
    """
    if isinstance(features, dict):
        df = pd.DataFrame([features])
    elif isinstance(features, list):
        df = pd.DataFrame([features], columns=[f"f{i}" for i in range(len(features))])
    else:
        raise ValueError("Unsupported features format (must be dict or list)")
    return df


def _risk_category_from_score(score: float) -> str:
    """
    Просте правило:
    - score >= 0.7 -> "LOW_RISK"
    - 0.4 <= score < 0.7 -> "MEDIUM_RISK"
    - score < 0.4 -> "HIGH_RISK"
    """
    if score >= 0.7:
        return "LOW_RISK"
    elif score >= 0.4:
        return "MEDIUM_RISK"
    else:
        return "HIGH_RISK"


def predict_risk_for_features(
    features: Union[Dict[str, Any], List[float]],
    model_name: str = "rf",
) -> Dict[str, Any]:
    """
    Основна функція для використання з інших модулів.
    """
    if rf_classifier is None and booster_model is None:
        load_models()

    df = features_to_dataframe(features)

    if model_name == "rf":
        if rf_classifier is None:
            raise RuntimeError("RandomForest classifier is not loaded.")
        model = rf_classifier
    elif model_name == "gb":
        if booster_model is None:
            raise RuntimeError("GradientBoosting model is not loaded.")
        model = booster_model
    else:
        raise ValueError("model_name must be 'rf' or 'gb'")

    if hasattr(model, "predict_proba"):
        proba = model.predict_proba(df)[0]
        score = float(proba[1])
    else:
        pred = model.predict(df)[0]
        score = float(pred)
        if score < 0 or score > 1:
            score = 1 / (1 + np.exp(-score))

    category = _risk_category_from_score(score)

    return {
        "score": score,
        "category": category,
        "model": type(model).__name__,
        "input_shape": list(df.shape),
    }


def _predict_from_csv(csv_path: str, model_name: str = "rf") -> None:
    """
    Читає CSV-файл з ознаками заявок і виводить ризики для кожного рядка.
    """
    if not os.path.exists(csv_path):
        print(f"[predict_risk] ERROR: file not found: {csv_path}")
        return

    load_models()

    df = pd.read_csv(csv_path)
    print(f"[predict_risk] Loaded CSV with shape {df.shape} from {csv_path}")

    results = []
    for idx, row in df.iterrows():
        res = predict_risk_for_features(row.to_dict(), model_name=model_name)
        results.append({
            "index": idx,
            "score": res["score"],
            "category": res["category"],
        })
        print(
            f"Row {idx}: score={res['score']:.4f}, category={res['category']}"
        )

    out_path = os.path.splitext(csv_path)[0] + "_with_risk.csv"
    df_out = df.copy()
    df_out["risk_score"] = [r["score"] for r in results]
    df_out["risk_category"] = [r["category"] for r in results]
    df_out.to_csv(out_path, index=False)
    print(f"[predict_risk] Results saved to {out_path}")


def _demo_single_prediction() -> None:
    """
    Якщо скрипт запущений без аргументів — демо-прогноз.
    """
    load_models()

    demo_features = {
        "budget": 100000,
        "team_experience": 5,
        "duration_months": 12,
        "previous_grants": 2,
        "field_score": 0.8,
        "region_risk": 0.2,
    }

    print("[predict_risk] Demo features:", demo_features)

    res = predict_risk_for_features(demo_features, model_name="rf")
    print(
        f"[predict_risk] Demo result -> score={res['score']:.4f}, "
        f"category={res['category']}, model={res['model']}"
    )


if __name__ == "__main__":
    # Використання:
    #   python -m ml_module.src.predict_risk
    #   python -m ml_module.src.predict_risk ml_module/data/applications.csv
    #   python -m ml_module.src.predict_risk ml_module/data/applications.csv gb
    if len(sys.argv) == 1:
        _demo_single_prediction()
    else:
        csv_path = sys.argv[1]
        model_name = sys.argv[2] if len(sys.argv) > 2 else "rf"
        _predict_from_csv(csv_path, model_name=model_name)
