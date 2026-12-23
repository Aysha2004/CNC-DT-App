from predict import BASE_LIFE, predict

LEVELS = ["normal", "warning", "critical"]
ADVICE = {
    "normal": "Continue monitoring.",
    "warning": "Schedule an inspection soon and reduce the load.",
    "critical": "Stop and inspect, or replace the tool now.",
}

def recommend(readings):
    result = predict(readings)
    risk = result["failure_risk"]
    rul = result["rul_minutes"]
    power = readings["Torque"] * readings["Rotational speed"] * 2 * 3.14159 / 60

    # Current operating risk: conditions right now. It can rise and fall.
    reasons = []
    if risk >= 0.5:
        reasons.append("high failure risk from the ML model")
    elif risk >= 0.1:
        reasons.append("raised failure risk from the ML model")
    if rul < 30:
        reasons.append("very little tool life left at this speed")
    elif rul < 70:
        reasons.append("tool life running low at this speed")
    if power < 3500 or power > 9000:
        reasons.append("power outside the normal 3500-9000 W range")

    if risk >= 0.5 or rul < 30:
        operating = "critical"
    elif risk >= 0.1 or rul < 70 or power < 3500 or power > 9000:
        operating = "warning"
    else:
        operating = "normal"

    # Accumulated tool degradation: depends on wear only, so it cannot improve
    # until the tool is replaced. Same 70 and 30 minute limits, at reference speed.
    wear = readings["Tool wear"]
    life_left = BASE_LIFE - wear
    if life_left < 30:
        tool = "critical"
    elif life_left < 70:
        tool = "warning"
    else:
        tool = "normal"
    if tool != "normal":
        reasons.append(f"accumulated tool wear is {wear} min")

    # Overall status is the worse of the two.
    status = max(operating, tool, key=LEVELS.index)

    # Rule-based suggestions, one for each kind of problem found.
    actions = []
    if power > 9000:
        actions.append("Reduce torque or speed to bring spindle power below 9000 W.")
    if power < 3500:
        actions.append("Check the torque and speed settings: spindle power is below 3500 W.")
    if rul < 70:
        actions.append("Lower the spindle speed to extend tool life, or change the tool.")
    if tool != "normal":
        actions.append("Plan a tool replacement." if tool == "warning" else "Replace the tool before more cutting.")
    if risk >= 0.1:
        actions.append("Inspect the machine. The chart below shows what raised the model's risk.")

    return {"actions": actions, "status": status, "operating_status": operating, "tool_condition": tool,
            "advice": ADVICE[status], "reasons": reasons,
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