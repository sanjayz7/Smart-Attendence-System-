"""
Routes module for FAMS (Face Attendance Management System)
Organizes all Flask routes and endpoint handlers
"""

import time
import datetime
import threading
import uuid
import re
import io
import csv
import json
from pathlib import Path
import qrcode
import qrcode.image.svg
from flask import render_template, request, redirect, url_for, flash, Response, jsonify, send_from_directory
from database import get_db, StudentManager, AttendanceManager
from student_manager import StudentManagementService
from face_recognition_service import FaceRecognitionService
from email_service import EmailService, EmailTemplates
from config import DEFAULT_TRAINING_SAMPLES, DEFAULT_ATTENDANCE_DURATION

# React SPA build paths (frontend lives in CS/frontend)
FRONTEND_DIST = Path(__file__).parent / "frontend" / "dist"
FRONTEND_INDEX = FRONTEND_DIST / "index.html"

# Global variables for manual attendance
_manual_memory = []
tasks = {}

# Create service instances
face_service = FaceRecognitionService()
enhanced_face_service = None  # Will be set from app
email_service = EmailService()

# ---- React frontend helpers ----
def serve_react_app():
    """Return the built React SPA (dist/index.html).

    If the Vite build hasn't been generated yet, fall back to the legacy
    Flask template so the app still works during development.
    """
    if FRONTEND_INDEX.exists():
        return send_from_directory(FRONTEND_DIST, "index.html")
    return render_template("index.html", page_class="index-page")


def serve_react_asset(path):
    """Serve static assets from the Vite build output."""
    asset_path = FRONTEND_DIST / path
    if asset_path.exists():
        return send_from_directory(FRONTEND_DIST, path)
    return Response(status=404)

def set_enhanced_face_service(service):
    """Set the enhanced face recognition service instance"""
    global enhanced_face_service
    enhanced_face_service = service

def run_in_background(task_id, target, *args, **kwargs):
    """Run a function in background thread"""
    def wrapper():
        try:
            tasks[task_id] = "Running"
            target(*args, **kwargs)
            tasks[task_id] = "Completed"
        except Exception as e:
            tasks[task_id] = f"Error: {e}"
    
    threading.Thread(target=wrapper, daemon=True).start()

# Route handlers
def index():
    """Home page route"""
    return serve_react_app()

def register():
    """Student registration route"""
    if request.method == "POST":
        enrollment = request.form.get("enrollment", "").strip()
        name = request.form.get("name", "").strip()
        email = request.form.get("email", "").strip()
        samples = int(request.form.get("samples") or DEFAULT_TRAINING_SAMPLES)
        
        # Validate input
        email_ok = (not email) or re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email)
        if not enrollment.isdigit() or not name or not email_ok:
            flash("Enrollment must be numeric, name required, and email must be valid if provided.")
            return redirect(url_for("register"))
        
        # Start registration in background
        task_id = str(uuid.uuid4())
        run_in_background(task_id, _register_student_background, enrollment, name, samples, email)
        
        flash(f"Registration started. Check status at /status/{task_id}")
        return redirect(url_for("index"))
    
    return serve_react_app()

def _register_student_background(enrollment, name, samples, email):
    """Background registration process"""
    try:
        db = get_db()
        service = StudentManagementService(db)
        
        result = service.register_student(enrollment, name, email, samples)
        
        if result["success"]:
            # Send welcome email if configured
            if email and email_service.is_configured():
                try:
                    subject = f"Welcome to FAMS - {name}"
                    body = f"""Hello {name},

Welcome to the Face Attendance Management System (FAMS)!

Your registration has been completed successfully.
Enrollment: {enrollment}
Training Images: {result['images_captured']}

You can now use the system for attendance marking.

Regards,
FAMS Team"""
                    
                    email_service.send_email_async(email, subject, body)
                except Exception as e:
                    print(f"Failed to send welcome email: {e}")
        else:
            print(f"Registration failed: {result.get('error', 'Unknown error')}")
            
    except Exception as e:
        print(f"Background registration error: {e}")

def train():
    """Model training route"""
    if request.method == "POST":
        try:
            result = face_service.train_model()
            
            if result["success"]:
                flash(f"Model trained successfully with {result['faces_count']} faces.")
            else:
                flash(f"Training error: {result.get('error', 'Unknown error')}")
                
        except Exception as e:
            flash(f"Training error: {e}")
        
        return redirect(url_for("index"))
    
    return serve_react_app()

def auto_attendance():
    """Automatic attendance route"""
    if request.method == "POST":
        subject = request.form.get("subject", "").strip()
        duration = int(request.form.get("duration") or DEFAULT_ATTENDANCE_DURATION)
        
        if not subject:
            flash("Subject required.")
            return redirect(url_for("auto_attendance"))
        
        # Start attendance in background
        task_id = str(uuid.uuid4())
        run_in_background(task_id, _run_auto_attendance_background, subject, duration)
        
        flash(f"Attendance started. Check status at /status/{task_id}")
        return redirect(url_for("index"))
    
    return serve_react_app()

def _run_auto_attendance_background(subject, duration):
    """Background automatic attendance process"""
    try:
        if not enhanced_face_service:
            print("Enhanced face recognition service not available")
            return

        # Run face recognition using enhanced service
        result = enhanced_face_service.run_attendance_recognition(subject, duration)
        
        if result["success"]:
            # Save attendance records to database
            db = get_db()
            attendance_manager = AttendanceManager(db)
            student_manager = StudentManager(db)
            
            for record in result["attendance_records"]:
                enrollment = record.get("enrollment_id", record.get("enrollment", ""))
                name = record.get("student_name", "")
                
                # Get student name from DB if not provided
                if not name:
                    student = student_manager.get_student(str(enrollment))
                    if student:
                        name = student.get("name", "")
                
                if enrollment and name:
                    # Save attendance
                    attendance_manager.add_auto_attendance(
                        enrollment=str(enrollment),
                        name=name,
                        subject=subject,
                        date=record["date"],
                        time=record["time"]
                    )
                    
                    # Send email notification
                    student = student_manager.get_student(str(enrollment))
                    student_email = student.get("email") if student else None
                    if student_email and email_service.is_configured():
                        try:
                            subject_line, body = EmailTemplates.attendance_marked(
                                name, subject, record["date"], record["time"]
                            )
                            email_service.send_email_async(student_email, subject_line, body)
                        except Exception as e:
                            print(f"Failed to send attendance email: {e}")
            
            print(f"Auto attendance completed. {len(result['attendance_records'])} students marked.")
        else:
            print(f"Auto attendance failed: {result.get('error', 'Unknown error')}")
            
    except Exception as e:
        print(f"Background auto attendance error: {e}")

def manual_attendance():
    """Manual attendance route"""
    global _manual_memory
    
    if request.method == "POST":
        subject = request.form.get("subject", "").strip()
        enrollment = request.form.get("enrollment", "").strip()
        student = request.form.get("student", "").strip()
        action = request.form.get("action")
        
        if not subject:
            flash("Subject required.")
            return redirect(url_for("manual_attendance"))
        
        if action == "add":
            if not enrollment:
                flash("Enrollment required.")
            else:
                # Autofill missing student name from DB if available
                try:
                    db = get_db()
                    student_manager = StudentManager(db)
                    if not student:
                        student_doc = student_manager.get_student(enrollment)
                        if student_doc and student_doc.get("name"):
                            student = student_doc.get("name", "").strip()
                except Exception:
                    pass

                if not student:
                    flash("Student name required or not found for the enrollment.")
                else:
                    timestamp = time.time()
                    date = datetime.datetime.fromtimestamp(timestamp).strftime('%Y-%m-%d')
                    time_str = datetime.datetime.fromtimestamp(timestamp).strftime('%H:%M:%S')
                    
                    _manual_memory.append([enrollment, student, date, time_str, subject])
                    flash("Row added.")
        elif action == "delete":
            # Delete a row by its index
            try:
                idx = int(request.form.get("index", "-1"))
                if 0 <= idx < len(_manual_memory):
                    _manual_memory.pop(idx)
                    flash("Row removed.")
                else:
                    flash("Invalid row index.")
            except ValueError:
                flash("Invalid row index.")
                
        elif action == "save":
            if not _manual_memory:
                flash("No rows to save.")
            else:
                # Save to database
                db = get_db()
                attendance_manager = AttendanceManager(db)
                student_manager = StudentManager(db)
                
                for record in _manual_memory:
                    enrollment_val, name_val, date_val, time_val, subject_val = record
                    
                    # Save attendance
                    attendance_manager.add_manual_attendance(
                        enrollment=enrollment_val,
                        name=name_val,
                        subject=subject_val,
                        date=date_val,
                        time=time_val
                    )
                    
                    # Send email notification
                    student_doc = student_manager.get_student(enrollment_val)
                    if student_doc and student_doc.get("email"):
                        try:
                            subject_line, body = EmailTemplates.manual_attendance_marked(
                                name_val, subject_val, date_val, time_val
                            )
                            email_service.send_email_async(student_doc["email"], subject_line, body)
                        except Exception as e:
                            print(f"Failed to send manual attendance email: {e}")
                
                _manual_memory = []
                flash("Manual attendance saved to database.")
        
        return redirect(url_for("manual_attendance"))
    
    memory_display = [[r[0], r[1], r[2], r[3], r[4]] for r in _manual_memory]
    return serve_react_app()

def admin():
    """Admin dashboard route"""
    if request.method == "POST":
        username = request.form.get("username", "").strip()
        password = request.form.get("password", "").strip()
        
        if username == "admin" and password == "admin123":
            db = get_db()
            service = StudentManagementService(db)
            attendance_manager = AttendanceManager(db)
            
            # Get students with stats
            students_result = service.get_all_students_with_stats()
            students = []
            
            if students_result["success"]:
                for student in students_result["students"]:
                    students.append([
                        student["enrollment"],
                        student["name"],
                        student["date"],
                        student["time"],
                        student["training_images"]
                    ])
            
            # Get attendance records
            auto_attendance = attendance_manager.get_auto_attendance()
            manual_attendance = attendance_manager.get_manual_attendance()
            
            # Format attendance data
            auto_formatted = []
            for record in auto_attendance:
                auto_formatted.append([
                    record.get("enrollment", ""),
                    record.get("name", ""),
                    record.get("subject", ""),
                    record.get("date", ""),
                    record.get("time", "")
                ])
            
            manual_formatted = []
            for record in manual_attendance:
                manual_formatted.append([
                    record.get("enrollment", ""),
                    record.get("name", ""),
                    record.get("subject", ""),
                    record.get("date", ""),
                    record.get("time", "")
                ])
            
            return render_template(
                "admin_dashboard.html",
                students=students,
                auto_attendance=auto_formatted,
                manual_attendance=manual_formatted,
                page_class="admin-page"
            )
        else:
            flash("Incorrect credentials.")
            return redirect(url_for("admin"))
    
    return serve_react_app()

def remove_student():
    """Student removal route"""
    enrollment = request.form.get("enrollment", "").strip()
    
    if not enrollment:
        flash("Enrollment number is required.")
        return redirect(url_for("admin"))
    
    try:
        db = get_db()
        service = StudentManagementService(db)
        
        result = service.remove_student(enrollment)
        
        if result["success"]:
            flash(result["message"])
        else:
            flash(f"Error removing student: {result.get('error', 'Unknown error')}")
            
    except Exception as e:
        flash(f"Error removing student: {e}")
    
    return redirect(url_for("admin"))

def test_email():
    """Email testing route"""
    if request.method == "POST":
        test_email_addr = request.form.get("email", "").strip()
        
        if test_email_addr:
            if not email_service.is_configured():
                flash("SMTP not configured. Check environment variables.")
                return redirect(url_for("test_email"))
            
            # Send test email
            subject, body = EmailTemplates.test_email()
            
            try:
                email_service.send_email_async(test_email_addr, subject, body)
                flash(f"Test email sent to {test_email_addr}")
            except Exception as e:
                flash(f"Email failed: {e}")
        else:
            flash("Please enter an email address")
        
        return redirect(url_for("test_email"))
    
    # Show SMTP configuration status
    smtp_config = email_service.get_config_info()
    smtp_status = {
        "SMTP_HOST": "✓" if smtp_config["host"] else "✗",
        "SMTP_PORT": "✓" if smtp_config["port"] else "✗",
        "SMTP_USER": "✓" if smtp_config["user"] else "✗",
        "SMTP_PASS": "✓" if smtp_config["password"] else "✗",
        "SMTP_FROM": "✓" if smtp_config["from_email"] else "✗"
    }
    
    return render_template("test_email.html", smtp_status=smtp_status, page_class="test-email-page")

def status(task_id):
    """Task status route"""
    return tasks.get(task_id, "Unknown task")


def analytics():
    """Analytics dashboard route — attendance % per student/subject, at-risk alerts"""
    if FRONTEND_INDEX.exists():
        return serve_react_app()

    try:
        db = get_db()
        from database import AttendanceManager, StudentManager
        att_mgr = AttendanceManager(db)
        stu_mgr = StudentManager(db)

        all_students = list(db.students.find({}, {"_id": 0, "enrollment": 1, "name": 1}))
        auto_records = list(db.attendance.find({}, {"_id": 0}))
        manual_records = list(db.manual_attendance.find({}, {"_id": 0}))
        all_records = auto_records + manual_records

        # Unique subjects
        subjects = sorted(set(r.get("subject", "") for r in all_records if r.get("subject")))

        # Per-subject attendance counts
        subject_counts = {s: 0 for s in subjects}
        for r in all_records:
            s = r.get("subject", "")
            if s in subject_counts:
                subject_counts[s] += 1

        # Per-student per-subject attendance %
        student_stats = []
        at_risk = []
        for stu in all_students:
            enr = str(stu.get("enrollment", ""))
            name = stu.get("name", "")
            stu_records = [r for r in all_records if str(r.get("enrollment", "")) == enr]
            total = len(stu_records)
            per_subject = {}
            for s in subjects:
                s_count = sum(1 for r in stu_records if r.get("subject") == s)
                total_sessions = subject_counts.get(s, 1) or 1
                pct = round((s_count / total_sessions) * 100, 1)
                per_subject[s] = {"count": s_count, "pct": pct}
            # Overall %
            total_sessions_all = len(all_records) or 1
            overall_pct = round((total / total_sessions_all) * 100, 1) if all_records else 0
            entry = {"enrollment": enr, "name": name, "total": total,
                     "per_subject": per_subject, "overall_pct": overall_pct}
            student_stats.append(entry)
            if subjects:
                # At-risk: any subject below 75%
                low_subjects = [s for s in subjects if per_subject.get(s, {}).get("pct", 100) < 75]
                if low_subjects:
                    at_risk.append({**entry, "low_subjects": low_subjects})

        # Monthly trend (last 6 months)
        months = []
        month_counts = []
        today = datetime.date.today()
        for i in range(5, -1, -1):
            d = today.replace(day=1) - datetime.timedelta(days=i * 28)
            m_str = d.strftime("%Y-%m")
            label = d.strftime("%b %Y")
            count = sum(1 for r in all_records if str(r.get("date", "")).startswith(m_str))
            months.append(label)
            month_counts.append(count)

        return render_template(
            "analytics.html",
            page_class="analytics-page",
            subjects=subjects,
            subject_counts=subject_counts,
            student_stats=student_stats,
            at_risk=at_risk,
            months=months,
            month_counts=month_counts,
            total_students=len(all_students),
            total_records=len(all_records),
        )
    except Exception as e:
        flash(f"Analytics error: {e}")
        return redirect(url_for("index"))


def student_portal():
    """Student self-service portal — look up own attendance"""
    if FRONTEND_INDEX.exists():
        return serve_react_app()

    records = None
    student_name = ""
    subject_filter = ""
    enrollment_query = ""
    subject_stats = {}

    if request.method == "POST":
        enrollment_query = request.form.get("enrollment", "").strip()
        subject_filter = request.form.get("subject", "").strip()

        if not enrollment_query:
            flash("Please enter your enrollment number.")
        else:
            try:
                db = get_db()
                stu = db.students.find_one(
                    {"enrollment": enrollment_query}, {"_id": 0, "name": 1}
                )
                student_name = stu.get("name", "") if stu else ""

                if not student_name:
                    flash("No student found with that enrollment number.")
                else:
                    auto = list(db.attendance.find(
                        {"enrollment": enrollment_query}, {"_id": 0}
                    ).sort([("date", -1), ("time", -1)]))
                    manual = list(db.manual_attendance.find(
                        {"enrollment": enrollment_query}, {"_id": 0}
                    ).sort([("date", -1), ("time", -1)]))

                    all_r = [{**r, "type": "Auto"} for r in auto] + \
                            [{**r, "type": "Manual"} for r in manual]

                    if subject_filter:
                        all_r = [r for r in all_r if r.get("subject") == subject_filter]

                    records = sorted(all_r, key=lambda x: (x.get("date", ""), x.get("time", "")), reverse=True)

                    # Per-subject attendance %
                    all_subjects = sorted(set(r.get("subject", "") for r in
                                             list(db.attendance.find({}, {"_id": 0, "subject": 1})) +
                                             list(db.manual_attendance.find({}, {"_id": 0, "subject": 1}))
                                             if r.get("subject")))

                    all_att = list(db.attendance.find({}, {"_id": 0})) + \
                              list(db.manual_attendance.find({}, {"_id": 0}))

                    for s in all_subjects:
                        total_s = sum(1 for r in all_att if r.get("subject") == s)
                        student_s = sum(1 for r in all_r if r.get("subject") == s)
                        pct = round((student_s / total_s) * 100, 1) if total_s else 0
                        subject_stats[s] = {"attended": student_s, "total": total_s, "pct": pct}

            except Exception as e:
                flash(f"Error fetching records: {e}")

    return render_template(
        "student_portal.html",
        page_class="student-portal-page",
        records=records,
        student_name=student_name,
        enrollment_query=enrollment_query,
        subject_filter=subject_filter,
        subject_stats=subject_stats,
    )


def qr_attendance():
    """QR Code attendance: generate session QR + mark via form submission"""
    if FRONTEND_INDEX.exists():
        return serve_react_app()

    message = ""
    qr_svg = None
    session_token = ""

    if request.method == "POST":
        action = request.form.get("action", "")

        if action == "generate":
            subject = request.form.get("subject", "").strip()
            if not subject:
                flash("Subject required to generate QR.")
            else:
                import hashlib
                today = datetime.date.today().isoformat()
                session_token = hashlib.sha256(f"{subject}{today}".encode()).hexdigest()[:12].upper()

                qr_data = json.dumps({"token": session_token, "subject": subject, "date": today})
                factory = qrcode.image.svg.SvgImage
                qr = qrcode.QRCode(error_correction=qrcode.constants.ERROR_CORRECT_L, box_size=8, border=2)
                qr.add_data(qr_data)
                qr.make(fit=True)
                img = qr.make_image(image_factory=factory)
                buf = io.BytesIO()
                img.save(buf)
                qr_svg = buf.getvalue().decode("utf-8")

                return render_template(
                    "qr_attendance.html",
                    page_class="qr-page",
                    qr_svg=qr_svg,
                    session_token=session_token,
                    subject=subject,
                    message="",
                )

        elif action == "mark":
            enrollment = request.form.get("enrollment", "").strip()
            subject = request.form.get("subject", "").strip()
            token_input = request.form.get("token", "").strip().upper()

            if not enrollment or not subject or not token_input:
                flash("All fields required.")
            else:
                import hashlib
                today = datetime.date.today().isoformat()
                expected_token = hashlib.sha256(f"{subject}{today}".encode()).hexdigest()[:12].upper()

                if token_input != expected_token:
                    flash("Invalid session token. Please ask your faculty for the correct code.")
                else:
                    try:
                        db = get_db()
                        stu = db.students.find_one({"enrollment": enrollment}, {"_id": 0, "name": 1})
                        if not stu:
                            flash("Enrollment not found. Please register first.")
                        else:
                            name = stu.get("name", "")
                            now = datetime.datetime.now()
                            # Prevent duplicate for same day + subject
                            existing = db.attendance.find_one({
                                "enrollment": enrollment,
                                "subject": subject,
                                "date": today
                            })
                            if existing:
                                flash(f"Attendance already marked for {subject} today.")
                            else:
                                db.attendance.insert_one({
                                    "enrollment": enrollment,
                                    "name": name,
                                    "subject": subject,
                                    "date": today,
                                    "time": now.strftime("%H:%M:%S"),
                                    "method": "QR"
                                })
                                flash(f"✅ Attendance marked for {name} in {subject}!")
                    except Exception as e:
                        flash(f"Error marking attendance: {e}")

    return render_template("qr_attendance.html", page_class="qr-page",
                           qr_svg=None, session_token="", subject="", message="")


def export_attendance():
    """Export all attendance records as CSV download"""
    try:
        db = get_db()
        auto = list(db.attendance.find({}, {"_id": 0}).sort("date", -1))
        manual = list(db.manual_attendance.find({}, {"_id": 0}).sort("date", -1))

        output = io.StringIO()
        writer = csv.writer(output)
        writer.writerow(["Enrollment", "Name", "Subject", "Date", "Time", "Type"])
        for r in auto:
            writer.writerow([r.get("enrollment", ""), r.get("name", ""),
                             r.get("subject", ""), r.get("date", ""),
                             r.get("time", ""), "Auto"])
        for r in manual:
            writer.writerow([r.get("enrollment", ""), r.get("name", ""),
                             r.get("subject", ""), r.get("date", ""),
                             r.get("time", ""), "Manual"])

        output.seek(0)
        filename = f"attendance_{datetime.date.today().isoformat()}.csv"
        return Response(
            output.getvalue(),
            mimetype="text/csv",
            headers={"Content-Disposition": f"attachment;filename={filename}"}
        )
    except Exception as e:
        flash(f"Export error: {e}")
        return redirect(url_for("admin"))


def api_stats():
    """JSON API endpoint for analytics charts"""
    try:
        db = get_db()
        auto = list(db.attendance.find({}, {"_id": 0}))
        manual = list(db.manual_attendance.find({}, {"_id": 0}))
        all_records = auto + manual

        subjects = sorted(set(r.get("subject", "") for r in all_records if r.get("subject")))
        subject_counts = {s: sum(1 for r in all_records if r.get("subject") == s) for s in subjects}

        today = datetime.date.today()
        months = []
        month_counts = []
        for i in range(5, -1, -1):
            d = today.replace(day=1) - datetime.timedelta(days=i * 28)
            m_str = d.strftime("%Y-%m")
            months.append(d.strftime("%b %Y"))
            month_counts.append(sum(1 for r in all_records if str(r.get("date", "")).startswith(m_str)))

        return jsonify({
            "total_students": db.students.count_documents({}),
            "total_records": len(all_records),
            "auto_count": len(auto),
            "manual_count": len(manual),
            "subjects": subjects,
            "subject_counts": [subject_counts[s] for s in subjects],
            "trend_labels": months,
            "trend_data": month_counts,
        })
    except Exception as e:
        return jsonify({"error": str(e)}), 500

def test_camera():
    """Test camera access route"""
    try:
        result = face_service.test_camera_access()
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}

def system_info():
    """System information route"""
    try:
        result = face_service.get_system_info()
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}

def validate_images():
    """Validate training images route"""
    try:
        result = face_service.validate_training_images()
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}

def cleanup_images():
    """Clean up poor quality images route"""
    try:
        min_quality = float(request.args.get("min_quality", 80.0))
        result = face_service.cleanup_poor_quality_images(min_quality)
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}

def retrain_model():
    """Retrain the face recognition model route"""
    try:
        result = face_service.train_model()
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}

# -----------------------------
# Deep Learning routes (new)
# -----------------------------
def deep_train():
    """Train the deep learning face recognition model"""
    try:
        result = enhanced_face_service.train_model()
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}

def deep_attendance():
    """Run attendance using the deep learning recognizer"""
    try:
        if request.method == "POST":
            subject = request.form.get("subject", "").strip()
            duration = int(request.form.get("duration") or DEFAULT_ATTENDANCE_DURATION)
        else:
            subject = request.args.get("subject", "").strip()
            duration = int(request.args.get("duration") or DEFAULT_ATTENDANCE_DURATION)

        if not subject:
            return {"success": False, "error": "Subject required"}

        return enhanced_face_service.run_attendance_recognition(subject, duration)
    except Exception as e:
        return {"success": False, "error": str(e)}

def deep_model_info():
    """Get info about the deep learning model"""
    try:
        return enhanced_face_service.get_model_info()
    except Exception as e:
        return {"success": False, "error": str(e)}

def deep_dashboard():
    """Serve the deep learning dashboard"""
    return render_template("deep_learning_dashboard.html", page_class="deep-learning-page")

def deep_ui_test():
    """Serve the deep learning UI test page"""
    return render_template("test_deep_ui.html", page_class="deep-ui-test-page")

# Enhanced service routes
def enhanced_train():
    """Train the enhanced face recognition model"""
    try:
        result = enhanced_face_service.train_model()
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}

def enhanced_attendance():
    """Run attendance using the enhanced recognizer"""
    try:
        if request.method == "POST":
            subject = request.form.get("subject", "").strip()
            duration = int(request.form.get("duration") or DEFAULT_ATTENDANCE_DURATION)
        else:
            subject = request.args.get("subject", "").strip()
            duration = int(request.args.get("duration") or DEFAULT_ATTENDANCE_DURATION)

        if not subject:
            return {"success": False, "error": "Subject required"}

        return enhanced_face_service.run_attendance_recognition(subject, duration)
    except Exception as e:
        return {"success": False, "error": str(e)}

def enhanced_model_info():
    """Get info about the enhanced model"""
    try:
        return enhanced_face_service.get_model_info()
    except Exception as e:
        return {"success": False, "error": str(e)}

def enhanced_capture():
    """Capture training images using enhanced service"""
    try:
        if request.method == "POST":
            enrollment = request.form.get("enrollment", "").strip()
            name = request.form.get("name", "").strip()
            samples = int(request.form.get("samples") or DEFAULT_TRAINING_SAMPLES)
            
            if not enrollment or not name:
                return {"success": False, "error": "Enrollment and name required"}
            
            result = enhanced_face_service.capture_training_images(enrollment, name, samples)
            return result
        else:
            return {"success": False, "error": "POST method required"}
    except Exception as e:
        return {"success": False, "error": str(e)}

def enhanced_cleanup():
    """Clean up student data using enhanced service"""
    try:
        enrollment = request.form.get("enrollment", "").strip()
        if not enrollment:
            return {"success": False, "error": "Enrollment required"}
        
        result = enhanced_face_service.cleanup_student_data(enrollment)
        return result
    except Exception as e:
        return {"success": False, "error": str(e)}

def health_check():
    """Health check endpoint for monitoring"""
    try:
        # Basic system checks
        import cv2
        import numpy as np
        from datetime import datetime
        
        health_status = {
            "status": "healthy",
            "timestamp": datetime.now().isoformat(),
            "version": "1.0.0",
            "opencv_version": cv2.__version__,
            "numpy_version": np.__version__,
            "python_version": "3.11.9",  # Your Python version
            "environment": "development"
        }
        
        return health_status
        
    except Exception as e:
        # logger.error(f"Health check failed: {e}") # Assuming logger is defined elsewhere
        return {
            "status": "unhealthy",
            "error": str(e),
            "timestamp": datetime.now().isoformat()
        }

def system_overview():
    """Get comprehensive system overview"""
    try:
        import cv2
        import numpy as np
        import sys
        from datetime import datetime
        
        info = {
            "app_name": "FAMS - Face Attendance Management System",
            "version": "1.0.0",
            "python_version": sys.version,
            "platform": sys.platform,
            "opencv_version": cv2.__version__,
            "numpy_version": np.__version__,
            "tensorflow_version": "N/A",
            "timestamp": datetime.now().isoformat()
        }
        
        # Try to get TensorFlow version
        try:
            import tensorflow as tf
            info["tensorflow_version"] = tf.__version__
        except ImportError:
            pass
        
        return info
        
    except Exception as e:
        return {"error": str(e)}

# Route registration function
def register_routes(app):
    """Register all routes with the Flask app"""
    app.add_url_rule("/", "index", index)
    app.add_url_rule("/register", "register", register, methods=["GET", "POST"])
    app.add_url_rule("/train", "train", train, methods=["GET", "POST"])
    app.add_url_rule("/auto_attendance", "auto_attendance", auto_attendance, methods=["GET", "POST"])
    app.add_url_rule("/manual_attendance", "manual_attendance", manual_attendance, methods=["GET", "POST"])
    app.add_url_rule("/admin", "admin", admin, methods=["GET", "POST"])
    app.add_url_rule("/remove_student", "remove_student", remove_student, methods=["POST"])
    app.add_url_rule("/test_email", "test_email", test_email, methods=["GET", "POST"])
    app.add_url_rule("/status/<task_id>", "status", status)
    app.add_url_rule("/test_camera", "test_camera", test_camera)
    app.add_url_rule("/system_info", "system_info", system_info)

    # New analytics & portal routes
    app.add_url_rule("/analytics", "analytics", analytics)
    app.add_url_rule("/student_portal", "student_portal", student_portal, methods=["GET", "POST"])
    app.add_url_rule("/qr_attendance", "qr_attendance", qr_attendance, methods=["GET", "POST"])
    app.add_url_rule("/export_attendance", "export_attendance", export_attendance)
    app.add_url_rule("/api/stats", "api_stats", api_stats)

    # Deep learning routes
    app.add_url_rule("/deep/train", "deep_train", deep_train, methods=["POST", "GET"])
    app.add_url_rule("/deep/attendance", "deep_attendance", deep_attendance, methods=["POST", "GET"])
    app.add_url_rule("/deep/model_info", "deep_model_info", deep_model_info)
    app.add_url_rule("/deep/dashboard", "deep_dashboard", deep_dashboard)
    app.add_url_rule("/deep/ui_test", "deep_ui_test", deep_ui_test)

    # Enhanced service routes
    app.add_url_rule("/enhanced/train", "enhanced_train", enhanced_train, methods=["POST", "GET"])
    app.add_url_rule("/enhanced/attendance", "enhanced_attendance", enhanced_attendance, methods=["POST", "GET"])
    app.add_url_rule("/enhanced/model_info", "enhanced_model_info", enhanced_model_info)
    app.add_url_rule("/enhanced/capture", "enhanced_capture", enhanced_capture, methods=["POST"])
    app.add_url_rule("/enhanced/cleanup", "enhanced_cleanup", enhanced_cleanup, methods=["POST"])

    app.add_url_rule("/health_check", "health_check", health_check)
    app.add_url_rule("/system/overview", "system_overview", system_overview)

    # React SPA client-side routes (hyphenated paths). These simply return
    # the built React app so browser routing can take over.
    spa_paths = [
        "/auto-attendance",
        "/manual-attendance",
        "/qr-attendance",
        "/student-portal",
    ]
    for path in spa_paths:
        endpoint_name = f"spa_{path.strip('/').replace('-', '_') or 'home'}"
        # Only register if not already present to avoid duplicate rule errors
        if endpoint_name not in app.view_functions:
            app.add_url_rule(path, endpoint_name, serve_react_app)

    # Serve built asset files (JS/CSS) from Vite dist during production
    if "react_assets" not in app.view_functions:
        app.add_url_rule("/assets/<path:path>", "react_assets", serve_react_asset)
