import { useEffect, useRef, useState } from 'react';
import './App.css'

function App() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [keypoints, setKeypoints] = useState<Array<Array<[number, number]>>>([]);
  const wsRef = useRef<WebSocket>(null);


  useEffect(() => {
    // Open WebSocket
    wsRef.current = new WebSocket("ws://localhost:8000/ws");
    wsRef.current.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log(data)
      setKeypoints(data.keypoints || []);
    };

    // Get webcam
    // navigator.mediaDevices.getUserMedia({ video: true }).then((stream) => {
    //   if(videoRef.current){
    //     videoRef.current.srcObject = stream;
    //     videoRef.current.play();
    //   }
    // });

    // Cleanup on unmount
    return () => wsRef.current?.close();
  }, []);

  useEffect(() => {
    const offscreen = document.createElement("canvas");
    offscreen.width = 320; // downscale for sending
    offscreen.height = 240;
    const offCtx = offscreen.getContext("2d");

    const sendFrame = () => {
      if (videoRef.current && offCtx && wsRef.current?.readyState === WebSocket.OPEN) {
        offCtx.drawImage(videoRef.current, 0, 0, offscreen.width, offscreen.height);
        offscreen.toBlob((blob) => {if (blob){wsRef.current?.send(blob)}}, "image/webp", 0.6);
      }
      setTimeout(sendFrame, 200); // ~5 FPS
    };
    sendFrame();
  }, []);

  useEffect(() => {
    const drawLoop = () => {
      const canvas = canvasRef.current;
      const video = videoRef.current;
      if (canvas && video) {
        const ctx = canvas.getContext("2d");
        if(!ctx) return
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        // Clear previous
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // Draw skeleton
        keypoints.forEach((person) => {
          person.forEach(([x, y]) => {
            ctx.beginPath();
            ctx.arc(x * (canvas.width / 320), y * (canvas.height / 240), 4, 0, 2 * Math.PI);
            ctx.fillStyle = "red";
            ctx.fill();
          });
        });
      }
      requestAnimationFrame(drawLoop);
    };
    drawLoop();
  }, [keypoints]);

  return (
    <>
      <div className='video_wrapper'>
        <video ref={videoRef} autoPlay playsInline muted loop src='/video3.mp4'></video>
        <canvas ref={canvasRef}></canvas>
      </div>
      <h1>{keypoints.length} people detected</h1>
    </>
  )
}

export default App
