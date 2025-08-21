import cv2
import numpy as np
from io import BytesIO
from PIL import Image
from fastapi import FastAPI, WebSocket
from ultralytics import YOLO

app = FastAPI()
model = YOLO("last.pt")  # replace with your trained YOLO pose model


@app.get("/")
def root():
    return {"status": "server running"}


@app.post("/predict")
def predict_media():
    pass

@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    print("connection open")
    await ws.accept()
    while True:
        try:
            # Receive image bytes from client
            data = await ws.receive_bytes()
            img = Image.open(BytesIO(data)).convert("RGB")
            img = np.array(img)

            # Run YOLO inference
            results = model(img, verbose=False)
            keypoints = []
            if results[0].keypoints is not None:
                keypoints = results[0].keypoints.xy.cpu().tolist()

            # Send back JSON with keypoints
            await ws.send_json({"keypoints": keypoints})
        except Exception as e:
            print("Error:", e)
            break
