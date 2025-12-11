# ml_module/src/utils.py
"""
Утилітні функції для ML-модуля:
- Шляхи до директорій (base, models, data)
- Завантаження CSV-файлів
- Виділення числових ознак та цільової змінної
- Просте логування
"""

import os
from typing import List, Tuple, Optional

import pandas as pd

# ---------- Базові шляхи ----------

BASE_DIR = os.path.dirname(os.path.dirname(__file__))  # ml_module/
MODELS_DIR = os.path.join(BASE_DIR, "models")
DATA_DIR = os.path.join(BASE_DIR, "data")


def ensure_directories() -> None:
    """
    Створює директорії models/ та data/ якщо вони відсутні.
    """
    os.makedirs(MODELS_DIR, exist_ok=True)
    os.makedirs(DATA_DIR, exist_ok=True)


# ---------- Логування ----------

def _log(prefix: str, message: str) -> None:
    print(f"[{prefix}] {message}")


def log_info(message: str) -> None:
    _log("INFO", message)


def log_warn(message: str) -> None:
    _log("WARN", message)


def log_error(message: str) -> None:
    _log("ERROR", message)


# ---------- Робота з CSV ----------

def load_csv(filename: str) -> pd.DataFrame:
    """
    Завантажує CSV з директорії data/.
    :param filename: ім'я файлу, наприклад "historical_projects.csv"
    """
    ensure_directories()
    path = os.path.join(DATA_DIR, filename)

    if not os.path.exists(path):
        raise FileNotFoundError(f"CSV file not found: {path}")

    log_info(f"Loading CSV from {path}")
    df = pd.read_csv(path)
    log_info(f"Loaded CSV with shape {df.shape}")
    return df


def get_numeric_features_and_target(
    df: pd.DataFrame,
    target_col: Optional[str] = None
) -> Tuple[pd.DataFrame, Optional[pd.Series], List[str]]:
    """
    Виділяє числові ознаки (features) та, за бажанням, цільову змінну (target).
    """
    numeric_cols = df.select_dtypes(include=["int64", "float64"]).columns.tolist()

    if not numeric_cols:
        raise ValueError("No numeric columns found in DataFrame")

    y = None
    if target_col is not None:
        if target_col not in numeric_cols:
            raise ValueError(
                f"Target column '{target_col}' not found among numeric columns: {numeric_cols}"
            )
        numeric_cols.remove(target_col)
        y = df[target_col]

    if not numeric_cols:
        raise ValueError("No feature columns left after removing target column")

    X = df[numeric_cols]
    log_info(
        f"Using numeric features: {numeric_cols} "
        f"(X shape: {X.shape}{', y shape: ' + str(y.shape) if y is not None else ''})"
    )

    return X, y, numeric_cols
