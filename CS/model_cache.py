import cv2
import pickle
import os
from pathlib import Path
from typing import Optional
import logging

logger = logging.getLogger(__name__)

class ModelCache:
    def __init__(self, cache_dir: str = ".model_cache"):
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(exist_ok=True)
        self.models = {}
    
    def get_cascade(self, cascade_name: str = 'haarcascade_frontalface_default.xml'):
        if cascade_name in self.models:
            return self.models[cascade_name]
        
        cascade_path = cv2.data.haarcascades + cascade_name
        cascade = cv2.CascadeClassifier(cascade_path)
        
        if cascade.empty():
            logger.error(f"Failed to load cascade: {cascade_name}")
            return None
        
        self.models[cascade_name] = cascade
        logger.info(f"Loaded cascade: {cascade_name}")
        return cascade
    
    def get_lbph_recognizer(self):
        if 'lbph' in self.models:
            return self.models['lbph']
        
        recognizer = cv2.face.LBPHFaceRecognizer_create()
        self.models['lbph'] = recognizer
        return recognizer
    
    def save_model(self, model_name: str, model_path: str):
        """Save trained model to cache"""
        cache_file = self.cache_dir / f"{model_name}.pkl"
        try:
            with open(cache_file, 'wb') as f:
                pickle.dump(model_path, f)
            logger.info(f"Model cached: {model_name}")
        except Exception as e:
            logger.error(f"Failed to cache model: {e}")
    
    def load_model(self, model_name: str) -> Optional[str]:
        """Load model from cache"""
        cache_file = self.cache_dir / f"{model_name}.pkl"
        if cache_file.exists():
            try:
                with open(cache_file, 'rb') as f:
                    return pickle.load(f)
            except Exception as e:
                logger.error(f"Failed to load model from cache: {e}")
        return None
    
    def clear_cache(self):
        """Clear all cached models"""
        self.models.clear()
        logger.info("Model cache cleared")

class BatchProcessor:
    def __init__(self, batch_size: int = 32):
        self.batch_size = batch_size
        self.queue = []
    
    def add(self, item):
        """Add item to batch queue"""
        self.queue.append(item)
        if len(self.queue) >= self.batch_size:
            return self.process()
        return None
    
    def process(self):
        """Process accumulated batch"""
        if not self.queue:
            return []
        
        batch = self.queue[:self.batch_size]
        self.queue = self.queue[self.batch_size:]
        logger.info(f"Processing batch of {len(batch)} items")
        return batch
    
    def flush(self):
        """Process remaining items"""
        if self.queue:
            batch = self.queue
            self.queue = []
            logger.info(f"Flushing batch of {len(batch)} items")
            return batch
        return []
    
    def clear(self):
        """Clear queue"""
        self.queue.clear()

model_cache = ModelCache()
batch_processor = BatchProcessor()
