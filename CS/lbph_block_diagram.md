# LBPH Face Recognition - Simple Block Diagram

## LBPH Face Recognition Process

```mermaid
graph TD
    A[Input Image] --> B[Face Detection]
    B --> C[Face Extraction]
    C --> D[LBPH Feature Extraction]
    D --> E[Model Training/Recognition]

    E --> F{Training or Recognition?}
    F -->|Training| G[Store LBPH Features]
    F -->|Recognition| H[Compare with Stored Features]

    H --> I[Calculate Confidence]
    I --> J{Confidence > Threshold?}
    J -->|Yes| K[Recognized: Return ID]
    J -->|No| L[Not Recognized]

    G --> M[Save Trained Model]
```

## Key LBPH Components

### 1. Face Detection
- Uses Haar Cascade Classifier
- Detects faces in input images
- Returns face coordinates (x, y, w, h)

### 2. Face Extraction
- Crops face region from image
- Converts to grayscale
- Normalizes face size

### 3. LBPH Feature Extraction
- Divides face into regions
- Calculates Local Binary Patterns
- Creates histogram of patterns
- Generates feature vector

### 4. Model Training
- Collects LBPH features from training images
- Associates features with student IDs
- Trains LBPH recognizer model
- Saves model to file

### 5. Face Recognition
- Extracts LBPH features from input face
- Compares with trained model
- Returns best match and confidence score
- Uses confidence threshold for validation

## Configuration Parameters

- **Scale Factor**: 1.3 (face detection sensitivity)
- **Min Neighbors**: 5 (face detection accuracy)
- **Confidence Threshold**: 70 (recognition threshold)
- **Training Samples**: 70 images per student

## Data Flow

```
Camera/Webcam --> Face Detection --> LBPH Processing --> Database/Model --> Recognition Result
```

## Integration Points

- **Web Interface**: Flask routes for user interaction
- **Database**: MongoDB for storing student info and attendance
- **Email Service**: SMTP for notifications
- **File Storage**: Local directories for training images and models
