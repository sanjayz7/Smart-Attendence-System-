# FAMS Application Flow Diagram

This document provides a visual flow diagram of the Face Attendance Management System (FAMS) application.

## Overall Application Architecture

```mermaid
graph TD
    A[User] --> B[Flask App app.py]
    B --> C[Routes routes.py]
    C --> D[Services]
    D --> E[Database database.py]
    D --> F[Email Service email_service.py]
    D --> G[Face Recognition face_recognition_service.py]
    E --> H[MongoDB]
    F --> I[SMTP Server]
    G --> J[Camera/OpenCV]
    C --> K[Templates]
    K --> L[HTML Response]
    B --> L
```

## Detailed Flow: Student Registration

```mermaid
sequenceDiagram
    participant U as User
    participant R as Route Handler (/register)
    participant SMS as StudentManagementService
    participant FRS as FaceRecognitionService
    participant DB as DatabaseManager
    participant ES as EmailService

    U->>R: POST /register (enrollment, name, email, samples)
    R->>SMS: register_student()
    SMS->>FRS: capture_training_images()
    FRS->>FRS: Access camera & capture images
    FRS-->>SMS: Images captured
    SMS->>DB: save_student()
    DB-->>SMS: Student saved
    SMS-->>R: Registration result
    R->>ES: send_welcome_email() (if email provided)
    ES-->>R: Email sent
    R-->>U: Redirect to home with flash message
```

## Detailed Flow: Automatic Attendance

```mermaid
sequenceDiagram
    participant U as User
    participant R as Route Handler (/auto_attendance)
    participant FRS as FaceRecognitionService
    participant DB as DatabaseManager
    participant SM as StudentManager
    participant AM as AttendanceManager
    participant ES as EmailService

    U->>R: POST /auto_attendance (subject, duration)
    R->>FRS: run_attendance_recognition()
    FRS->>FRS: Start camera recognition loop
    FRS-->>R: Recognition results (enrollments detected)
    R->>SM: get_student() for each detected enrollment
    SM->>DB: Query student info
    DB-->>SM: Student data
    SM-->>R: Student info
    R->>AM: add_auto_attendance()
    AM->>DB: Save attendance record
    DB-->>AM: Record saved
    AM-->>R: Attendance saved
    R->>ES: send_attendance_email() for each student
    ES-->>R: Emails sent
    R-->>U: Redirect to home with status
```

## Detailed Flow: Model Training

```mermaid
sequenceDiagram
    participant U as User
    participant R as Route Handler (/train)
    participant FRS as FaceRecognitionService

    U->>R: POST /train
    R->>FRS: train_model()
    FRS->>FRS: Load training images
    FRS->>FRS: Train face recognition model
    FRS-->>R: Training result (success/failure)
    R-->>U: Redirect with flash message
```

## Detailed Flow: Admin Dashboard

```mermaid
sequenceDiagram
    participant U as User
    participant R as Route Handler (/admin)
    participant SMS as StudentManagementService
    participant AM as AttendanceManager
    participant DB as DatabaseManager

    U->>R: POST /admin (username, password)
    R->>R: Validate credentials
    R->>SMS: get_all_students_with_stats()
    SMS->>DB: Query students
    DB-->>SMS: Student list
    SMS-->>R: Students data
