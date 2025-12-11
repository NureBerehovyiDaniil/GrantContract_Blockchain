# ml_module/src/train_classifier.py
"""
Навчання моделей класифікації для оцінки заявок:
- RandomForest -> rf_classifier.pkl
- GradientBoosting -> booster_model.pkl

Основне джерело даних: ml_module/data/historical_projects.csv
(якщо файл відсутній, генеруємо штучні дані).
"""

import os
import joblib
import numpy as np
import pandas as pd

from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier
from sklearn.datasets import make_classification

from ml_module.src.utils import (
    MODELS_DIR,
    load_csv,
    get_numeric_features_and_target,
    log_info,
    log_warn,
)

RF_CLASSIFIER_PATH = os.path.join(MODELS_DIR, "rf_classifier.pkl")
BOOSTER_MODEL_PATH = os.path.join(MODELS_DIR, "booster_model.pkl")


def load_or_generate_data():
    """
    Завантажує історичні дані, якщо файл існує,
    інакше генерує штучний датасет.
    """
    try:
        df = load_csv("historical_projects.csv")
        X, y, feature_names = get_numeric_features_and_target(df, target_col="outcome")
        log_info(f"Using features: {feature_names}")
        return X.values, y.values
    except FileNotFoundError:
        log_warn("historical_projects.csv not found, generating synthetic data...")
        X, y = make_classification(
            n_samples=500,
            n_features=6,
            n_informative=4,
            n_redundant=0,
            random_state=42,
        )
        log_info(f"Synthetic X shape: {X.shape}, y shape: {y.shape}")
        return X, y


def train_random_forest(X, y):
    log_info("Training RandomForest classifier...")

    rf_clf = RandomForestClassifier(
        n_estimators=150,
        max_depth=None,
        random_state=42
    )
    rf_clf.fit(X, y)

    joblib.dump(rf_clf, RF_CLASSIFIER_PATH)
    log_info(f"rf_classifier saved to {RF_CLASSIFIER_PATH}")


def train_gradient_boosting(X, y):
    log_info("Training GradientBoosting classifier...")

    gb_clf = GradientBoostingClassifier(
        n_estimators=100,
        learning_rate=0.1,
        max_depth=3,
        random_state=42
    )
    gb_clf.fit(X, y)

    joblib.dump(gb_clf, BOOSTER_MODEL_PATH)
    log_info(f"booster_model saved to {BOOSTER_MODEL_PATH}")


def main():
    log_info(f"Models dir: {MODELS_DIR}")

    X, y = load_or_generate_data()

    train_random_forest(X, y)
    train_gradient_boosting(X, y)

    log_info("TRAIN_CLASSIFIER: Done.")


if __name__ == "__main__":
    main()
