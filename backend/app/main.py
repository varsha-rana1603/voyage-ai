import os
from html import escape
from pathlib import Path
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, Response
from pydantic import BaseModel

MEDIA = Path(__file__).resolve().parent.parent / "media"
SLOTS = ("hero", "1", "2", "3")
# In-memory for now; becomes destinations + destination_images tables.
CATALOG = {
    "santorini": ("Santorini", "Greece", 205),
    "swiss-alps": ("Swiss Alps", "Switzerland", 130),
    "paris": ("Paris", "France", 25),
    "bali": ("Bali", "Indonesia", 95),
    "maldives": ("Maldives", "Maldives", 185),
}


class Showcase(BaseModel):
    slug: str
    name: str
    country: str
    hero: str
    cards: list[str]


app = FastAPI(title="VoyageAI API")

# Comma-separated exact origins, e.g. the Vercel production domain.
origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:3000,http://127.0.0.1:3000")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip().rstrip("/") for o in origins.split(",") if o.strip()],
    allow_origin_regex=os.getenv("ALLOWED_ORIGIN_REGEX") or None,  # optional: previews
    allow_methods=["GET"],
)


def find(slug: str, slot: str) -> Path | None:
    for ext in ("webp", "jpg", "jpeg", "png"):
        p = MEDIA / slug / f"{slot}.{ext}"
        if p.is_file():
            return p
    return None


def url(slug: str, slot: str) -> str:
    p = find(slug, slot)
    version = int(p.stat().st_mtime) if p else 0  # busts cache on replace
    return f"/api/media/{slug}/{slot}?v={version}"


@app.get("/api/destinations/showcase", response_model=list[Showcase])
def showcase():
    return [Showcase(slug=s, name=n, country=c, hero=url(s, "hero"),
                     cards=[url(s, i) for i in SLOTS[1:]])
            for s, (n, c, _) in CATALOG.items()]


@app.get("/api/media/{slug}/{slot}")
def media(slug: str, slot: str):
    if slug not in CATALOG or slot not in SLOTS:  # also blocks path traversal
        raise HTTPException(404, "Unknown image")
    if p := find(slug, slot):
        return FileResponse(p)
    name, _, hue = CATALOG[slug]
    label = escape(name if slot == "hero" else f"{name} {slot}")
    svg = f'''<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="700" viewBox="0 0 1600 700">
<defs><linearGradient id="g" x2="0" y2="1"><stop stop-color="hsl({hue},65%,68%)"/>
<stop offset="1" stop-color="hsl({hue},55%,24%)"/></linearGradient></defs>
<rect width="1600" height="700" fill="url(#g)"/>
<text x="800" y="370" fill="white" font-family="sans-serif" font-size="80" text-anchor="middle">{label}</text></svg>'''
    return Response(svg, media_type="image/svg+xml", headers={"Cache-Control": "no-store"})