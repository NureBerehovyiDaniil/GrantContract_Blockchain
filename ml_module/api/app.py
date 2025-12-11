# ml_module/api/app.py
import os
from typing import Any, Dict, List, Union, Optional

from fastapi import FastAPI, HTTPException, Query
from pydantic import BaseModel

import numpy as np
import pandas as pd
import joblib

# --------- Шляхи до моделей ---------

BASE_DIR = os.path.dirname(os.path.dirname(__file__))  # ml_module/
MODELS_DIR = os.path.join(BASE_DIR, "models")

CLASSIFIER_PATH = os.path.join(MODELS_DIR, "rf_classifier.pkl")
ANOMALY_MODEL_PATH = os.path.join(MODELS_DIR, "anomaly_detector.pkl")

app = FastAPI(title="Grant ML Module", version="1.0.0")

classifier_model = None
anomaly_model = None


# ---------- Pydantic схеми ----------

class PredictRequest(BaseModel):
    features: Union[Dict[str, Any], List[float]]


class PredictResponse(BaseModel):
    score: float
    details: Optional[Dict[str, Any]] = None


class AnomalyRequest(BaseModel):
    data: List[Union[Dict[str, Any], List[float]]]


class AnomalyResponse(BaseModel):
    anomalies: List[int]
    details: Optional[Dict[str, Any]] = None


class HealthResponse(BaseModel):
    status: str
    classifier_loaded: bool
    anomaly_model_loaded: bool


# ---------- Завантаження моделей ----------

def load_models() -> None:
    global classifier_model, anomaly_model

    # ----- Classifier -----
    if os.path.exists(CLASSIFIER_PATH):
        try:
            classifier_model = joblib.load(CLASSIFIER_PATH)
            print(f"[ML] Classifier model loaded from {CLASSIFIER_PATH}")
        except Exception as e:
            classifier_model = None
            print(f"[ML] ERROR: failed to load classifier from {CLASSIFIER_PATH}: {e}")
    else:
        print(f"[ML] WARNING: Classifier file not found: {CLASSIFIER_PATH}")

    # ----- Anomaly model -----
    if os.path.exists(ANOMALY_MODEL_PATH):
        try:
            anomaly_model = joblib.load(ANOMALY_MODEL_PATH)
            print(f"[ML] Anomaly model loaded from {ANOMALY_MODEL_PATH}")
        except Exception as e:
            anomaly_model = None
            print(f"[ML] ERROR: failed to load anomaly model from {ANOMALY_MODEL_PATH}: {e}")
    else:
        print(f"[ML] WARNING: Anomaly model file not found: {ANOMALY_MODEL_PATH}")


@app.on_event("startup")
def on_startup():
    load_models()


# ---------- Допоміжні функції ----------

def features_to_dataframe(features: Union[Dict[str, Any], List[float]]) -> pd.DataFrame:
    """
    Перетворює features в pandas.DataFrame з 1 рядком.
    """
    if isinstance(features, dict):
        df = pd.DataFrame([features])
    elif isinstance(features, list):
        df = pd.DataFrame([features], columns=[f"f{i}" for i in range(len(features))])
    else:
        raise ValueError("Unsupported features format")
    return df


def data_to_dataframe(data: List[Union[Dict[str, Any], List[float]]]) -> pd.DataFrame:
    """
    Перетворює список записів у DataFrame.
    """
    if not data:
        raise ValueError("Empty data list")

    if isinstance(data[0], dict):
        df = pd.DataFrame(data)
    elif isinstance(data[0], list):
        max_len = max(len(row) for row in data)
        padded = [row + [0] * (max_len - len(row)) for row in data]
        columns = [f"f{i}" for i in range(max_len)]
        df = pd.DataFrame(padded, columns=columns)
    else:
        raise ValueError("Unsupported data format")

    return df


# ---------- Ендпоінти ----------

@app.get("/health", response_model=HealthResponse)
def health_check():
    """
    Простий health-check для mlService.js → GET /health
    """
    return HealthResponse(
        status="ok",
        classifier_loaded=classifier_model is not None,
        anomaly_model_loaded=anomaly_model is not None,
    )


@app.post("/predict", response_model=PredictResponse)
def predict(
    request: PredictRequest,
    application_id: Optional[int] = Query(None),
    model: str = Query("rf", description="Which model to use: 'rf' or 'gb' (rf by default)")
):
    """
    Отримати risk score для заявки.

    Виклик з Node:
        POST /predict
        body: { "features": { ... } }
    """
    if classifier_model is None:
        raise HTTPException(status_code=500, detail="Classifier model not loaded")

    try:
        df = features_to_dataframe(request.features)

        # predict_proba, якщо доступно
        if hasattr(classifier_model, "predict_proba"):
            proba = classifier_model.predict_proba(df)[0]
            score = float(proba[1])  # proba класу 1
        else:
            pred = classifier_model.predict(df)[0]
            score = float(pred)
            if score < 0 or score > 1:
                score = 1 / (1 + np.exp(-score))

        return PredictResponse(
            score=score,
            details={
                "model": type(classifier_model).__name__,
                "input_shape": list(df.shape),
                "application_id": application_id,
            },
        )

    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        print("[ML] /predict error:", repr(e))
        raise HTTPException(status_code=500, detail="Prediction failed")


@app.post("/anomaly", response_model=AnomalyResponse)
def anomaly(request: AnomalyRequest):
    """
    Виявлення аномальних записів (наприклад, транзакцій).
    """
    if anomaly_model is None:
        raise HTTPException(status_code=500, detail="Anomaly model not loaded")

    try:
        df = data_to_dataframe(request.data)

        preds = anomaly_model.fit_predict(df)
        anomalies_idx = [i for i, v in enumerate(preds) if v == -1]

        return AnomalyResponse(
            anomalies=anomalies_idx,
            details={
                "model": type(anomaly_model).__name__,
                "input_shape": list(df.shape),
                "total": len(preds),
            },
        )

    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))
    except Exception as e:
        print("[ML] /anomaly error:", repr(e))
        raise HTTPException(status_code=500, detail="Anomaly detection failed")
