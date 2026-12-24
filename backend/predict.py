from pathlib import Path
import joblib
import pandas as pd

model = joblib.load(Path(__file__).parent / "models" / "XGBoost.pkl")

# --- Assumptions for the physics-based RUL (we state these in the report) ---
BASE_LIFE = 240    # minutes of tool life at the reference speed (end of the dataset's 200-240 min tool-wear failure window)
REF_RPM = 1500     # reference speed, close to the dataset's average
N = 0.25           # Taylor exponent (assumed typical value, not measured)

def estimate_rul(rpm, tool_wear):
    # Taylor: V * T^n = C, and V is proportional to rpm, so T2 = T1 * (rpm1 / rpm2)^(1/n)
    life = BASE_LIFE * (REF_RPM / rpm) ** (1 / N)
    return max(0, life - tool_wear)

def features(readings):
    """The model's input row, built from raw readings."""
    r = dict(readings)
    r["temp_diff"] = r["Process temperature"] - r["Air temperature"]
    r["power"] = r["Torque"] * r["Rotational speed"] * 2 * 3.14159 / 60
    r["Type"] = {"L": 0, "M": 1, "H": 2}[r["Type"]]
    columns = ["Type", "Air temperature", "Process temperature", "Rotational speed",
               "Torque", "Tool wear", "temp_diff", "power"]
    return pd.DataFrame([r])[columns]

def predict(readings):
    X = features(readings)
    risk = float(model.predict_proba(X)[0, 1])
    rul = estimate_rul(readings["Rotational speed"], readings["Tool wear"])
    return {"failure_risk": round(risk, 3), "rul_minutes": round(rul, 1)}

if __name__ == "__main__":
    base = {"Type": "M", "Air temperature": 298.1, "Process temperature": 308.6,
            "Rotational speed": 1500, "Torque": 40, "Tool wear": 50}
    print("normal:    ", predict(base))
    print("fast RPM:  ", predict({**base, "Rotational speed": 1800}))
    print("worn tool: ", predict({**base, "Tool wear": 210}))