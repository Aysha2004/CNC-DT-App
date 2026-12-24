"""SHAP explanations for the XGBoost model.

XGBoost calculates TreeSHAP values itself (pred_contribs), so no extra library is
needed. Values are in log-odds: above 0 pushes the failure risk up, below 0 down.
They explain the model, not the physical cause of a failure.
"""
from functools import lru_cache
from pathlib import Path

import pandas as pd
import xgboost as xgb
from sklearn.model_selection import train_test_split

from predict import features, model


def shap_values(X):
    """One row per input: a value for each feature, then the base value."""
    return model.get_booster().predict(xgb.DMatrix(X), pred_contribs=True)


def explain_reading(readings):
    X = features(readings)
    row = shap_values(X)[0]
    parts = [{"feature": name, "value": round(float(X[name].iloc[0]), 1), "shap": round(float(v), 3)}
             for name, v in zip(X.columns, row[:-1])]
    parts.sort(key=lambda p: abs(p["shap"]), reverse=True)
    return {"base_value": round(float(row[-1]), 3), "contributions": parts}


@lru_cache
def global_importance():
    """Average size of each feature's SHAP value over the 2,000 test rows."""
    df = pd.read_csv(Path(__file__).parent / "data" / "ai4i2020.csv")
    df["temp_diff"] = df["Process temperature"] - df["Air temperature"]
    df["power"] = df["Torque"] * df["Rotational speed"] * 2 * 3.14159 / 60
    df["Type"] = df["Type"].map({"L": 0, "M": 1, "H": 2})
    y = df["Machine failure"]
    X = df.drop(columns=["UID", "Product ID", "Machine failure", "TWF", "HDF", "PWF", "OSF", "RNF"])
    _, X_test, _, _ = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)
    X_test = X_test[features({"Type": "M", "Air temperature": 298, "Process temperature": 308,
                              "Rotational speed": 1500, "Torque": 40, "Tool wear": 0}).columns]
    means = abs(shap_values(X_test)[:, :-1]).mean(axis=0)
    ranked = [{"feature": n, "importance": round(float(v), 3)} for n, v in zip(X_test.columns, means)]
    return sorted(ranked, key=lambda p: p["importance"], reverse=True)
