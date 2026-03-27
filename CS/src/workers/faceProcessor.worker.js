importScripts('https://cdn.jsdelivr.net/npm/@tensorflow/tfjs@4.10.0/dist/tf.min.js');
importScripts('https://cdn.jsdelivr.net/npm/@tensorflow-models/blazeface@0.0.7/dist/blazeface.min.js');
importScripts('https://cdn.jsdelivr.net/npm/@tensorflow-models/facemesh@0.0.5/dist/facemesh.min.js');

let blazeModel = null;
let meshModel = null;

self.onmessage = async (event) => {
  const { type, data } = event.data;

  try {
    switch (type) {
      case 'load_models':
        await loadModels();
        self.postMessage({ type: 'models_loaded', success: true });
        break;

      case 'analyze_texture':
        const quality = analyzeTextureQuality(data.imageData);
        self.postMessage({ type: 'texture_analysis_result', quality });
        break;

      default:
        self.postMessage({ type: 'error', message: 'Unknown command' });
    }
  } catch (error) {
    self.postMessage({ type: 'error', message: error.message });
  }
};

async function loadModels() {
  if (!blazeModel) {
    blazeModel = await blazeface.load();
  }
  if (!meshModel) {
    meshModel = await facemesh.load();
  }
}

function analyzeTextureQuality(imageData) {
  const data = imageData.data;
  let mean = 0;
  let variance = 0;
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
  return Math.min(1, variance / 5000);
}
