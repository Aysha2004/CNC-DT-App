"""Check the saved models, SHAP and the running API. Run from backend/. No retraining."""
import json, subprocess, sys, time, urllib.request
import joblib, numpy as np, pandas as pd, shap
from sklearn.metrics import average_precision_score, f1_score, precision_score, recall_score
from sklearn.model_selection import train_test_split

EXPECTED = {"Random_Forest": [0.898, 0.779, 0.835, 0.851], "XGBoost": [0.844, 0.794, 0.818, 0.870]}
failed = []

def check(name, ok, detail=""):
    print(("PASS " if ok else "FAIL ") + name, detail, flush=True)
    if not ok:
        failed.append(name)

df = pd.read_csv("data/ai4i2020.csv")
df["temp_diff"] = df["Process temperature"] - df["Air temperature"]
df["power"] = df["Torque"] * df["Rotational speed"] * 2 * 3.14159 / 60
df["Type"] = df["Type"].map({"L": 0, "M": 1, "H": 2})
y = df["Machine failure"]
X = df.drop(columns=["UID", "Product ID", "Machine failure", "TWF", "HDF", "PWF", "OSF", "RNF"])
_, X_test, _, y_test = train_test_split(X, y, test_size=0.2, stratify=y, random_state=42)

models = {}
for name, expected in EXPECTED.items():
    m = models[name] = joblib.load(f"models/{name}.pkl")
    pred, prob = m.predict(X_test), m.predict_proba(X_test)[:, 1]
    got = [round(float(f(y_test, pred)), 3) for f in (precision_score, recall_score, f1_score)]
    got.append(round(float(average_precision_score(y_test, prob)), 3))
    check(f"{name} metrics", np.allclose(got, expected, atol=0.0015), got)

try:
    model, row = models["XGBoost"], X_test.iloc[:50]
    explainer = shap.TreeExplainer(model)
    values = explainer.shap_values(row)
    # SHAP values plus the base value should add up to the model's raw output.
    total = values.sum(axis=1) + np.ravel(explainer.expected_value)[0]
    margin = model.predict(row, output_margin=True)
    check("SHAP local values", np.allclose(total, margin, atol=0.01), f"shap {shap.__version__}")
except Exception as e:
    check("SHAP local values", False, repr(e))

try:
    from explain import shap_values
    row = X_test.iloc[:50]
    ours = shap_values(row)[:, :-1]
    check("API SHAP matches the shap library", np.allclose(ours, shap.TreeExplainer(models["XGBoost"]).shap_values(row), atol=0.001))
except Exception as e:
    check("API SHAP matches the shap library", False, repr(e))

server = subprocess.Popen([sys.executable, "-m", "uvicorn", "api:app", "--port", "8000"])

def call(path, body=None):
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request("http://127.0.0.1:8000" + path, data, {"Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.load(r)

try:
    for _ in range(60):
        try:
            call("/health")
            break
        except OSError:
            time.sleep(1)
    check("GET /health", call("/health") == {"status": "running"})
    base = {"Type": "M", "Air temperature": 298.1, "Process temperature": 308.6,
            "Rotational speed": 1500, "Torque": 40, "Tool wear": 50}
    r = call("/recommend", base)
    check("POST /recommend", r["status"] == "normal", r)
    s = call("/simulate", {"readings": base, "changes": {"Rotational speed": 1800, "Torque": 70}})
    check("POST /simulate", s["simulated"]["status"] == "critical", s["simulated"])

    from simulation import readings_at
    seen = {}
    for step in range(251):
        seen.setdefault(call("/recommend", readings_at(step))["status"], step)
    check("simulated run reaches all states", set(seen) == {"normal", "warning", "critical"},
          f"first step per status: {seen}")

    rank = ["normal", "warning", "critical"]
    before = call("/live/140")
    call("/simulate", {"readings": before["readings"], "changes": {"Rotational speed": 2500, "Torque": 70}})
    check("what-if leaves the live run unchanged", call("/live/140") == before)

    worn = readings_at(220)
    e = call("/explain", worn)
    log_odds = e["base_value"] + sum(p["shap"] for p in e["contributions"])
    risk = 1 / (1 + np.exp(-log_odds))
    check("local SHAP adds up to the model risk", abs(risk - e["result"]["failure_risk"]) < 0.01, round(float(risk), 3))
    check("global SHAP covers all 8 features", len(call("/explain/global")) == 8)

    run = [call(f"/live/{step}")["result"] for step in range(251)]
    tool = [rank.index(x["tool_condition"]) for x in run]
    check("tool condition never reverses", tool == sorted(tool))
    check("overall status is never below tool condition",
          all(rank.index(x["status"]) >= t for x, t in zip(run, tool)))
except Exception as e:
    check("API", False, repr(e))
finally:
    server.terminate()

sys.exit(1 if failed else 0)
