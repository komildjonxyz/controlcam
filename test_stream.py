"""Exercise the live WebSocket handler with the recorded fixture instead of a webcam."""

import asyncio
import base64
import os
from unittest.mock import patch

import cv2
import numpy as np
from fastapi import WebSocketDisconnect

import server
from prepare_video import VIDEO


class Client:
    def __init__(self):
        self.headers = {"origin": "http://127.0.0.1:8798"}
        self.rows = []

    async def accept(self):
        pass

    async def send_json(self, packet):
        self.rows.append(packet)
        if len(self.rows) == 6:
            raise WebSocketDisconnect()


async def check():
    client = Client()
    with patch.dict(os.environ, {"ZAL_CAMERA": str(VIDEO), "ZAL_WEIGHTS": ""}):
        await asyncio.wait_for(server.camera(client), 60)
    assert len(client.rows) == 6 and not server.lock.locked()
    for row in client.rows:
        assert row["model"].startswith("LibreYOLO26")
        assert len(row["c"]) == 8 and len(row["p"]) == 2 and row["box"]
        image = cv2.imdecode(np.frombuffer(base64.b64decode(row["jpg"]), np.uint8), 1)
        assert image.shape == (720, 1280, 3)
    assert client.rows[-1]["t"] > client.rows[0]["t"]
    print("OK: LibreYOLO26 /camera, 6 JPEG frames and clean disconnect")


if __name__ == "__main__":
    asyncio.run(check())
