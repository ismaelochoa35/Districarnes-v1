import os
from pathlib import Path


MEDIA_DIRECTORY = Path(
    os.getenv("MEDIA_DIRECTORY") or Path(__file__).resolve().parents[1] / "media"
)
PRIVATE_MEDIA_DIRECTORY = Path(
    os.getenv("PRIVATE_MEDIA_DIRECTORY")
    or Path(__file__).resolve().parents[1] / "private-media"
)
PAYMENT_PROOF_DIRECTORY = PRIVATE_MEDIA_DIRECTORY / "payment-proofs"
