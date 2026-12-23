# VoyageAI
API:  cd backend && pip install -r requirements.txt && uvicorn app.main:app --reload
Web:  cd frontend && npm install && npm run dev   (http://localhost:3000)
Tests: cd backend && python -m pytest -q

## Photos
Put files in backend/media/<slug>/ named hero, 1, 2, 3 (.webp/.jpg/.png), then reload.
Slugs: santorini, swiss-alps, paris, bali, maldives. Placeholders show until then.
Hero: about 2400x1050. Cards: about 800x800 with the subject centred (the crop changes).
