# FAMS Work Diagram - Simple Workflow

## Complete System Workflow

```mermaid
flowchart TD
    Start([Start System]) --> Setup[Setup & Configuration]
    Setup --> Register[Student Registration]

    Register --> Train[Model Training]
    Train --> Attendance[Attendance Recognition]

    Attendance --> Results[View Results]
    Results --> Admin[Admin Dashboard]

    Admin --> End([End System])

    %% Parallel processes
    Register -.-> Email[Send Welcome Email]
    Attendance -.-> Notify[Send Attendance Notification]

    %% Loops
    Train --> Train
    Attendance --> Attendance
```

## Step-by-Step Work Process

### 1. System Setup
```
├── Install Dependencies
├── Configure Database (MongoDB)
├── Configure Email (SMTP)
├── Set Environment Variables
└── Test Camera Access
```

### 2. Student Registration Process
```
├── Enter Student Details
│   ├── Enrollment Number
│   ├── Name
│   └── Email (optional)
├── Capture Training Images (70 samples)
├── Process Images with LBPH
├── Save to Database
└── Send Welcome Email
```

### 3. Model Training Process
```
├── Load All Training Images
├── Extract LBPH Features
├── Train Recognition Model
├── Save Model to File
└── Validate Model Accuracy
```

### 4. Attendance Recognition Process
```
├── Start Camera Stream
├── Detect Faces in Real-time
├── Extract LBPH Features
├── Compare with Trained Model
├── Record Attendance
├── Send Email Notifications
└── Display Results
```

### 5. Administration Process
```
├── View Student List
├── View Attendance Records
├── Remove Students
├── Test System Components
└── Generate Reports
```

## Key Workflows

### User Workflow
1. **Student**: Register → Attend Classes → Receive Notifications
2. **Administrator**: Setup System → Manage Students → Monitor Attendance

### System Workflow
1. **Registration**: User Input → Image Capture → Feature Extraction → Database Storage
2. **Training**: Load Images → Feature Processing → Model Creation → Model Saving
3. **Recognition**: Camera Input → Face Detection → Feature Matching → Attendance Recording

## Integration Flow

```
Web Browser → Flask Routes → Face Recognition Service → Database
                    ↓
            Email Service → SMTP Server
                    ↓
            File Storage → Training Images & Models
```

## Error Handling Workflow

```
Error Occurs → Log Error → Check System Status → Display User Message
                                                            ↓
                                                    Retry Operation / Manual Intervention
```

## Maintenance Workflow

```
Daily: Check System Health → Backup Data → Clean Temp Files
Weekly: Retrain Model → Update Dependencies → Review Logs
Monthly: Performance Analysis → System Optimization → Security Updates
