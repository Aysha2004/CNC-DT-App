from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from recommend import recommend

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