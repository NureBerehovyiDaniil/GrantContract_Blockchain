# ml_module/src/train_anomaly.py
"""
Навчання моделі виявлення аномалій:
- IsolationForest -> anomaly_detector.pkl

Основне джерело даних: ml_module/data/transactions.csv
(якщо файл відсутній, генеруємо штучні дані).
"""

import os
import joblib
import numpy as np

from sklearn.ensemble import IsolationForest
from sklearn.datasets import make_classification

from ml_module.src.utils import (
    MODELS_DIR,
    load_csv,
    get_numeric_features_and_target,
    log_info,
    log_warn,
)

ANOMALY_MODEL_PATH = os.path.join(MODELS_DIR, "anomaly_detector.pkl")


def load_or_generate_data():
    """
    Завантажує транзакції для аномалій, якщо файл існує,
    інакше генерує штучний датасет.
    """
    try:
        df = load_csv("transactions.csv")
        X, _, feature_names = get_numeric_features_and_target(df, target_col=None)
        log_info(f"Using features: {feature_names}")
        return X.values
    except FileNotFoundError:
        log_warn("transactions.csv not found, generating synthetic data...")
        X, _ = make_classification(
            n_samples=500,
            n_features=4,
            n_informative=3,
            n_redundant=0,
            random_state=42,
        )
        log_info(f"Synthetic X shape: {X.shape}")
        return X


def train_isolation_forest(X):
    log_info("Training IsolationForest anomaly model...")

    iso = IsolationForest(
        n_estimators=150,
        contamination=0.05,
        random_state=42
    )
    iso.fit(X)

    joblib.dump(iso, ANOMALY_MODEL_PATH)
    log_info(f"anomaly_detector saved to {ANOMALY_MODEL_PATH}")


def main():
    log_info(f"Models dir: {MODELS_DIR}")

    X = load_or_generate_data()
    train_isolation_forest(X)

    log_info("TRAIN_ANOMALY: Done.")


if __name__ == "__main__":
    main()
