import * as tf from '@tensorflow/tfjs';
import * as blazeface from '@tensorflow-models/blazeface';
import * as facemesh from '@tensorflow-models/facemesh';

let blaze_model = null;
let mesh_model = null;

const FRAME_SKIP_RATE = 2;
let frameCounter = 0;

export const loadModels = async () => {
  try {
    console.log('Loading TensorFlow models...');
    blaze_model = await blazeface.load();
    mesh_model = await facemesh.load();
    console.log('Models loaded successfully');
    return true;
  } catch (error) {
    console.error('Error loading models:', error);
    return false;
  }
};

export const detectFace = async (video) => {
  if (!blaze_model) return null;
  
  frameCounter++;
  if (frameCounter % FRAME_SKIP_RATE !== 0) {
    return null;
  }
  
  try {
    return tf.tidy(() => {
      return blaze_model.estimateFaces(video, false);
    });
  } catch (error) {
    console.error('Face detection error:', error);
    return null;
  }
};

export const detectFaceMesh = async (video) => {
  if (!mesh_model) return null;

  try {
    return tf.tidy(() => {
      return mesh_model.estimateFaces(video, false);
    });
  } catch (error) {
    console.error('Face mesh detection error:', error);
    return null;
  }
};

export const getEyeAspectRatio = (landmarks) => {
  if (!landmarks || landmarks.length < 468) return null;

  const leftEye = [
    landmarks[33], landmarks[163], landmarks[133], landmarks[155],
    landmarks[362], landmarks[466]
  ];
  
  const rightEye = [
    landmarks[263], landmarks[387], landmarks[362], landmarks[385],
    landmarks[362], landmarks[386]
  ];

  const calculateDistance = (p1, p2) => {
    const dx = p1[0] - p2[0];
    const dy = p1[1] - p2[1];
    return Math.sqrt(dx * dx + dy * dy);
  };

  const leftEyeAspectRatio = (
    calculateDistance(leftEye[1], leftEye[4]) +
    calculateDistance(leftEye[2], leftEye[3])
  ) / (2 * calculateDistance(leftEye[0], leftEye[5]));

  const rightEyeAspectRatio = (
    calculateDistance(rightEye[1], rightEye[4]) +
    calculateDistance(rightEye[2], rightEye[3])
  ) / (2 * calculateDistance(rightEye[0], rightEye[5]));

  return (leftEyeAspectRatio + rightEyeAspectRatio) / 2;
};

export const calculateFaceStability = (currentLandmarks, previousLandmarks) => {
  if (!currentLandmarks || !previousLandmarks) return 0;

  let totalDistance = 0;
  const maxLandmarks = Math.min(currentLandmarks.length, previousLandmarks.length);
  const step = Math.max(1, Math.floor(maxLandmarks / 50));

  for (let i = 0; i < maxLandmarks; i += step) {
    const current = currentLandmarks[i];
    const previous = previousLandmarks[i];
    const dx = current[0] - previous[0];
    const dy = current[1] - previous[1];
    const distance = Math.sqrt(dx * dx + dy * dy);
    totalDistance += distance;
  }

  const averageDistance = totalDistance / (maxLandmarks / step);
  const stability = Math.max(0, 1 - averageDistance / 50);

  return stability;
};

export const analyzeTextureQuality = (canvas, face) => {
  if (!canvas || !face) return 0;

  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  
  const width = Math.min(face.end[0] - face.start[0], 100);
  const height = Math.min(face.end[1] - face.start[1], 100);
  
  const imageData = ctx.getImageData(
    face.start[0],
    face.start[1],
    width,
    height
  );

  const data = imageData.data;
  let variance = 0;
  let mean = 0;
  const sampleRate = 4;

  for (let i = 0; i < data.length; i += sampleRate * 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    mean += gray;
  }

  mean /= (data.length / (sampleRate * 4));

  for (let i = 0; i < data.length; i += sampleRate * 4) {
    const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
    variance += Math.pow(gray - mean, 2);
  }

  variance /= (data.length / (sampleRate * 4));
  const quality = Math.min(1, variance / 5000);

  return quality;
};

export const detectBlink = (eyeAspectRatio, threshold = 0.2) => {
  return eyeAspectRatio < threshold;
};

export const calculateHeadPose = (landmarks) => {
  if (!landmarks || landmarks.length < 468) return null;

  const nose = landmarks[1];
  const leftEye = landmarks[33];
  const rightEye = landmarks[263];
  const forehead = landmarks[10];
  const chin = landmarks[152];

  const yaw = Math.atan2(rightEye[0] - leftEye[0], rightEye[1] - leftEye[1]) * (180 / Math.PI);
  const pitch = Math.atan2(forehead[1] - chin[1], forehead[0] - chin[0]) * (180 / Math.PI);
  const roll = Math.atan2(nose[0] - ((leftEye[0] + rightEye[0]) / 2), nose[1] - ((leftEye[1] + rightEye[1]) / 2)) * (180 / Math.PI);

  return { yaw, pitch, roll };
};

export const extractFaceFrame = (canvas, face, quality = 0.7) => {
  const ctx = canvas.getContext('2d');
  const faceCanvas = document.createElement('canvas');
  const faceCtx = faceCanvas.getContext('2d');

  const width = face.end[0] - face.start[0];
  const height = face.end[1] - face.start[1];

  faceCanvas.width = width;
  faceCanvas.height = height;

  faceCtx.drawImage(
    canvas,
    face.start[0],
    face.start[1],
    width,
    height,
    0,
    0,
    width,
    height
  );

  return faceCanvas.toDataURL('image/jpeg', quality);
};

export const compressImage = (imageData, maxWidth = 320, quality = 0.7) => {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      const ratio = maxWidth / img.width;
      canvas.width = maxWidth;
      canvas.height = img.height * ratio;
      
      const ctx = canvas.getContext('2d');
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.src = imageData;
  });
};

export const debounce = (func, delay) => {
  let timeoutId;
  return (...args) => {
    clearTimeout(timeoutId);
    timeoutId = setTimeout(() => func(...args), delay);
  };
};

export const resetFrameCounter = () => {
  frameCounter = 0;
};
