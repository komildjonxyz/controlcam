"""Local-only live camera server. The prerecorded analysis works directly in a browser."""

import asyncio
import base64
import os
import threading
import webbrowser
from pathlib import Path

import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import FileResponse, RedirectResponse
from fastapi.staticfiles import StaticFiles
from starlette.middleware.trustedhost import TrustedHostMiddleware

from prepare_video import SOURCE, VIDEO
from setup_weights import MODEL

ROOT = Path(__file__).resolve().parent
app = FastAPI()
app.add_middleware(TrustedHostMiddleware, allowed_hosts=["127.0.0.1", "localhost"])
lock = asyncio.Lock()


def frame(stream):
    import cv2

    item = next(stream, None)
    if item is None:
        return None
    rec, im = item
    rec["jpg"] = base64.b64encode(
        cv2.imencode(".jpg", im, [cv2.IMWRITE_JPEG_QUALITY, 82])[1]
    ).decode()
    return rec


@app.websocket("/camera")
async def camera(ws: WebSocket):
    if ws.headers.get("origin") not in (
        "http://localhost:8798",
        "http://127.0.0.1:8798",
    ):
        await ws.close(code=1008)
        return
    await ws.accept()
    if lock.locked():
        await ws.send_json({"error": "Kamera boshqa oynada ochiq."})
        await ws.close()
        return
    async with lock:
        it = None
        try:
            from vision import inference

            src = os.environ.get("ZAL_CAMERA", "0")
            it = inference(
                int(src) if src.isdecimal() else src,
                os.environ.get("ZAL_WEIGHTS") or None,
                live=True,
            )
            while True:
                packet = await asyncio.to_thread(frame, it)
                if packet is None:
                    break
                await ws.send_json(packet)
                await asyncio.sleep(0.01)
        except WebSocketDisconnect:
            return
        except Exception as exc:  # noqa: BLE001 - keep camera errors off the client
            print("Kamera:", type(exc).__name__)
            try:
                await ws.send_json(
                    {
                        "error": "Kamera ochilmadi. Manba, kutubxonalar va kamera ruxsatini tekshiring."
                    }
                )
            except (WebSocketDisconnect, RuntimeError, OSError):
                return
        finally:
            if it is not None:
                it.close()


@app.get("/api/health")
def health():
    return {
        "app": "Restoran",
        "model": Path(os.environ.get("ZAL_WEIGHTS") or MODEL).name,
        "tracker": "bytetrack",
    }


@app.get("/sample.mp4")
def sample():
    return FileResponse(VIDEO) if VIDEO.is_file() else RedirectResponse(SOURCE)


app.mount("/", StaticFiles(directory=ROOT / "web", html=True), name="web")
if __name__ == "__main__":
    threading.Timer(1.5, lambda: webbrowser.open("http://127.0.0.1:8798")).start()
    uvicorn.run(app, host="127.0.0.1", port=8798)
