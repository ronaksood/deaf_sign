import { HandLandmarkerResult } from '@mediapipe/tasks-vision';
import type { SignType } from '../data/signLevels';

// Helper: 2D Euclidean distance
const dist = (p1: any, p2: any) => Math.sqrt(Math.pow(p1.x - p2.x, 2) + Math.pow(p1.y - p2.y, 2));

export function detectSign(results: HandLandmarkerResult | null, targetSign: SignType): boolean {
  if (!results || !results.landmarks || results.landmarks.length === 0) {
    return false;
  }

  for (const landmarks of results.landmarks) {
    const wrist = landmarks[0];
    
    // A finger is "UP" if its tip is further from the wrist than its middle knuckle (PIP).
    const isIndexUp = dist(wrist, landmarks[8]) > dist(wrist, landmarks[6]);
    const isMiddleUp = dist(wrist, landmarks[12]) > dist(wrist, landmarks[10]);
    const isRingUp = dist(wrist, landmarks[16]) > dist(wrist, landmarks[14]);
    const isPinkyUp = dist(wrist, landmarks[20]) > dist(wrist, landmarks[18]);
    
    // Thumb: Is tip further from wrist than the MCP joint?
    const isThumbUp = dist(wrist, landmarks[4]) > dist(wrist, landmarks[2]);

    let matched = false;

    switch (targetSign) {
      case 'one': matched = isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp; break;
      case 'peace': matched = isIndexUp && isMiddleUp && !isRingUp && !isPinkyUp; break;
      case 'water': matched = isIndexUp && isMiddleUp && isRingUp && !isPinkyUp; break;
      case 'highfive': matched = isIndexUp && isMiddleUp && isRingUp && isPinkyUp && isThumbUp; break;
      case 'rock': matched = !isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp && !isThumbUp; break;
      case 'ice': matched = !isIndexUp && !isMiddleUp && !isRingUp && isPinkyUp; break;
      case 'love': matched = isIndexUp && !isMiddleUp && !isRingUp && isPinkyUp && isThumbUp; break;
      case 'fox': matched = !isIndexUp && isMiddleUp && isRingUp && isPinkyUp; break;
      case 'spider': matched = isIndexUp && isMiddleUp && !isRingUp && isPinkyUp; break;
      case 'super': matched = !isIndexUp && !isMiddleUp && !isRingUp && !isPinkyUp && isThumbUp; break;
      default: matched = false;
    }

    if (matched) return true;
  }

  return false;
}

export function getHandCenter(results: HandLandmarkerResult | null): { x: number, y: number } | null {
  if (!results || !results.landmarks || results.landmarks.length === 0) return null;
  const landmarks = results.landmarks[0];
  return { x: landmarks[9].x, y: landmarks[9].y };
}