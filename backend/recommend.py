from predict import predict

def recommend(readings):
    result = predict(readings)
    risk = result["failure_risk"]
    rul = result["rul_minutes"]
    power = readings["Torque"] * readings["Rotational speed"] * 2 * 3.14159 / 60

    reasons = []
    if risk >= 0.5:
        reasons.append("high failure risk from the ML model")
    elif risk >= 0.1:
        reasons.append("raised failure risk from the ML model")
    if rul < 30:
        reasons.append("very little tool life left")
    elif rul < 70:
        reasons.append("tool life running low")
    if power < 3500 or power > 9000:
        reasons.append("power outside the normal 3500-9000 W range")

    if risk >= 0.5 or rul < 30:
        status, advice = "critical", "Stop and inspect, or replace the tool now."
    elif risk >= 0.1 or rul < 70 or power < 3500 or power > 9000:
        status, advice = "warning", "Schedule an inspection soon and reduce the load."
    else:
        status, advice = "normal", "Continue monitoring."

    return {"status": status, "advice": advice, "reasons": reasons,
            "failure_risk": risk, "rul_minutes": rul, "power_w": round(power)}

if __name__ == "__main__":
    base = {"Type": "M", "Air temperature": 298.1, "Process temperature": 308.6,
            "Rotational speed": 1500, "Torque": 40, "Tool wear": 50}
    tests = {
        "normal": base,
        "worn tool": {**base, "Tool wear": 210},
        "too little power": {**base, "Torque": 10, "Rotational speed": 1300},
        "high torque + worn tool": {**base, "Torque": 70, "Tool wear": 200},
    }
    for name, readings in tests.items():
        print(name, "->", recommend(readings))