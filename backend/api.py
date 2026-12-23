from fastapi import FastAPI, Path
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from explain import explain_reading, global_importance
from recommend import recommend
from simulation import readings_at

app = FastAPI()

# lets the React dashboard (a different address) call this API later
app.add_middleware(CORSMiddleware, allow_origins=["*"],
                   allow_methods=["*"], allow_headers=["*"])

class WhatIf(BaseModel):
    readings: dict   # current machine readings
    changes: dict    # what the user changes, e.g. {"Rotational speed": 1800}

@app.get("/health")
def health():
    return {"status": "running"}

@app.post("/recommend")
def get_recommendation(readings: dict):
    return recommend(readings)

@app.post("/simulate")
def simulate(data: WhatIf):
    baseline = recommend(data.readings)
    changed = recommend({**data.readings, **data.changes})
    return {"baseline": baseline, "simulated": changed}
@app.get("/live/{step}")
def live(step: int = Path(ge=0, le=250)):
    """One step of the simulated run (generated readings, not measurements)."""
    readings = readings_at(step)
    return {"step": step, "readings": readings, "result": recommend(readings)}

@app.post("/explain")
def explain(readings: dict):
    return {"result": recommend(readings), **explain_reading(readings)}

@app.get("/explain/global")
def explain_global():
    return global_importance()
