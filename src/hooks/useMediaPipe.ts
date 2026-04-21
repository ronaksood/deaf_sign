import { useEffect, useRef, useState } from 'react';
import { FilesetResolver, HandLandmarker, HandLandmarkerResult } from '@mediapipe/tasks-vision';

export function useMediaPipe() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [handLandmarker, setHandLandmarker] = useState<HandLandmarker | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [results, setResults] = useState<HandLandmarkerResult | null>(null);
  const lastVideoTimeRef = useRef<number>(-1);

  useEffect(() => {
    let active = true;
    const initMediaPipe = async () => {
      try {
        const vision = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.3/wasm"
        );
        const landmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task",
            delegate: "CPU" // CRITICAL: CPU prevents WebGL context crashes!
          },
          runningMode: "VIDEO",
          numHands: 1, // 1 Hand is much faster/smoother for kids
          minHandDetectionConfidence: 0.6,
          minHandPresenceConfidence: 0.6,
          minTrackingConfidence: 0.6,
        });
        if (active) {
          setHandLandmarker(landmarker);
          setIsReady(true);
        }
      } catch (error) {
        console.error("Error initializing MediaPipe:", error);
      }
    };

    initMediaPipe();

    return () => {
      active = false;
      if (handLandmarker) handLandmarker.close();
    };
  }, []);

  useEffect(() => {
    let animationFrameId: number;
    
    const predictWebcam = () => {
      // Safety check: video must be fully playing with valid dimensions
      if (videoRef.current && handLandmarker && videoRef.current.readyState >= 2 && videoRef.current.videoWidth > 0) {
        // Only process if the video frame actually changed!
        if (videoRef.current.currentTime !== lastVideoTimeRef.current) {
          lastVideoTimeRef.current = videoRef.current.currentTime;
          const res = handLandmarker.detectForVideo(videoRef.current, performance.now());
          setResults(res);
        }
      }
      animationFrameId = requestAnimationFrame(predictWebcam);
    };

    if (isReady && videoRef.current) {
      navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } })
        .then((stream) => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.addEventListener("loadeddata", predictWebcam);
          }
        })
        .catch((err) => console.error("Error accessing webcam:", err));
    }

    return () => {
      cancelAnimationFrame(animationFrameId);
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [isReady, handLandmarker]);

  return { videoRef, isReady, results };
}