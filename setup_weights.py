from pathlib import Path
import urllib.request
from zipfile import ZipFile
from hashlib import sha256
import tempfile

p = Path(__file__).resolve().parent
target = p / "hall26.pt"
if not target.exists():
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "model.zip"
        urllib.request.urlretrieve(
            "https://d2ol7oe51mr4n9.cloudfront.net/user_3MVSb02Vd9ER08XQLSZpkQ0vc0Y/06122c42-1304-4f74-81f0-b528ecc3040f.zip",
            f,
        )
        with ZipFile(f) as z:
            raw = z.read("hall26.pt")
            if (
                sha256(raw).hexdigest()
                != "d43b603412e195e96e7e3901aa6ab2744611f0e40a838f093416200251e536d7"
            ):
                raise ValueError("Vazn fayli mos emas")
            target.write_bytes(raw)
