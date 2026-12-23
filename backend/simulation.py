"""Simulated run of one tool on one machine. Readings are generated, not measured.

Wear rises steadily. Speed, torque and temperatures drift smoothly, so the
Taylor-based RUL does not jump between steps. The same step number always gives
the same readings, which makes reset and demos repeatable.
"""
import math

MAX_WEAR = 250  # minutes; upper end of the dashboard's tool-wear slider


def readings_at(step, minutes_per_step=1):
    wear = min(MAX_WEAR, step * minutes_per_step)
    t = step * minutes_per_step
    air = 298.1 + 0.6 * math.sin(t / 37)
    return {
        "Type": "M",
        "Air temperature": round(air, 1),
        "Process temperature": round(air + 10.3 + 0.4 * math.sin(t / 23), 1),
        "Rotational speed": round(1500 + 60 * math.sin(t / 19) + 20 * math.sin(t / 7)),
        "Torque": round(40 + 5 * math.sin(t / 13) + 2 * math.sin(t / 5), 1),
        "Tool wear": wear,
    }
