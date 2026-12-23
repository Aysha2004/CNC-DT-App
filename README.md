# CNC Digital Twin (web application)

Web version of the CNC-DT prototype. In development.

- `backend/`: FastAPI engine and trained models from CNC-DT. Models unchanged; status logic in `recommend.py` updated.
- `backend/simulation.py`: simulated run of one tool. Readings are generated, not measured.

RUL is a physics-based estimate with assumed constants. AI4I 2020 is synthetic.

## Run the backend
    cd backend
    pip install -r requirements.txt
    python -m uvicorn api:app --reload
