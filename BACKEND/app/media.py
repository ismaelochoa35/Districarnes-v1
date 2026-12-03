import os
from pathlib import Path


MEDIA_DIRECTORY = Path(
    os.getenv("MEDIA_DIRECTORY") or Path(__file__).resolve().parents[1] / "media"
)
