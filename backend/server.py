from dotenv import load_dotenv
from pathlib import Path

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Depends, Query
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime, timezone, timedelta
from bson import ObjectId
import os, logging, uuid, secrets, math, re
import bcrypt, jwt

# ─── CONFIG ───────────────────────────────────────────────────
APP_NAME = os.environ.get("APP_NAME", "Lakshya Defence Academy")
APP_SHORT_NAME = os.environ.get("APP_SHORT_NAME", "LDA")
APP_STUDENT_ID_PREFIX = os.environ.get("APP_STUDENT_ID_PREFIX", "LDA")
APP_RECEIPT_PREFIX = os.environ.get("APP_RECEIPT_PREFIX", "LDA-RCP")
APP_PRIMARY_COLOR = os.environ.get("APP_PRIMARY_COLOR", "#1a2744")
JWT_SECRET = os.environ.get("JWT_SECRET", "fallback-secret-key-change-me")
JWT_ALGORITHM = "HS256"

mongo_url = os.environ["MONGO_URL"]
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ["DB_NAME"]]

app = FastAPI()
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO, format='%(asctime)s - %(name)s - %(levelname)s - %(message)s')
logger = logging.getLogger(__name__)

# ─── CORS ─────────────────────────────────────────────────────
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.environ.get("FRONTEND_URL", "http://localhost:3000"), os.environ.get("CORS_ORIGINS", "*")],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ─── HELPERS ──────────────────────────────────────────────────
def now():
    return datetime.now(timezone.utc)

def str_id():
    return str(uuid.uuid4())

def hash_password(pw: str) -> str:
    return bcrypt.hashpw(pw.encode("utf-8"), bcrypt.gensalt()).decode("utf-8")

def verify_password(plain: str, hashed: str) -> bool:
    return bcrypt.checkpw(plain.encode("utf-8"), hashed.encode("utf-8"))

def create_access_token(user_id: str, role: str) -> str:
    payload = {"sub": user_id, "role": role, "exp": now() + timedelta(hours=24), "type": "access"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def create_refresh_token(user_id: str) -> str:
    payload = {"sub": user_id, "exp": now() + timedelta(days=7), "type": "refresh"}
    return jwt.encode(payload, JWT_SECRET, algorithm=JWT_ALGORITHM)

def clean_doc(doc):
    if doc is None:
        return None
    d = {k: v for k, v in doc.items() if k != "_id"}
    return d

def clean_docs(docs):
    return [clean_doc(d) for d in docs]

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("access_token")
    if not token:
        auth_header = request.headers.get("Authorization", "")
        if auth_header.startswith("Bearer "):
            token = auth_header[7:]
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "access":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        user.pop("_id", None)
        user.pop("password_hash", None)
        return user
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid token")

def require_roles(*roles):
    async def checker(request: Request):
        user = await get_current_user(request)
        if user["role"] not in roles:
            raise HTTPException(status_code=403, detail="Insufficient permissions")
        return user
    return checker

def api_response(data=None, message="Success", success=True, pagination=None):
    resp = {"success": success, "message": message, "data": data}
    if pagination:
        resp["pagination"] = pagination
    return resp

def error_response(message, status_code=400):
    raise HTTPException(status_code=status_code, detail=message)

async def paginate(collection, query, page=1, limit=10, sort_field="created_at", sort_dir=-1):
    skip = (page - 1) * limit
    total = await collection.count_documents(query)
    total_pages = math.ceil(total / limit) if limit > 0 else 1
    cursor = collection.find(query, {"_id": 0}).sort(sort_field, sort_dir).skip(skip).limit(limit)
    rows = await cursor.to_list(limit)
    return rows, {"page": page, "limit": limit, "total": total, "total_pages": total_pages}

# ─── PYDANTIC MODELS ─────────────────────────────────────────
class LoginInput(BaseModel):
    email: str
    password: str

class StudentInput(BaseModel):
    name: str
    mobile: str
    email: Optional[str] = ""
    dob: Optional[str] = ""
    gender: Optional[str] = ""
    parent_name: Optional[str] = ""
    parent_mobile: Optional[str] = ""
    blood_group: Optional[str] = ""
    target_exam: Optional[str] = ""
    qualification: Optional[str] = ""
    address: Optional[str] = ""
    photo_url: Optional[str] = ""
    course_id: Optional[str] = ""
    batch_id: Optional[str] = ""

class CourseInput(BaseModel):
    name: str
    slug: Optional[str] = ""
    description: Optional[str] = ""
    duration_months: Optional[int] = 6
    fee_amount: Optional[float] = 0
    category: Optional[str] = ""
    syllabus: Optional[str] = ""
    is_active: Optional[bool] = True

class BatchInput(BaseModel):
    name: str
    course_id: str
    start_date: Optional[str] = ""
    end_date: Optional[str] = ""
    timing: Optional[str] = "morning"
    capacity: Optional[int] = 30
    teacher_name: Optional[str] = ""

class FeePaymentInput(BaseModel):
    student_id: str
    amount: float
    payment_method: Optional[str] = "cash"
    notes: Optional[str] = ""

class AttendanceInput(BaseModel):
    batch_id: str
    date: str
    records: List[dict]  # [{student_id, status}]

class AlumniInput(BaseModel):
    name: str
    exam_name: str
    selection_year: Optional[str] = ""
    rank: Optional[str] = ""
    photo_url: Optional[str] = ""
    batch_year: Optional[str] = ""

class LeadInput(BaseModel):
    name: str
    mobile: str
    interested_course: Optional[str] = ""
    source: Optional[str] = "website"
    notes: Optional[str] = ""

class SettingsInput(BaseModel):
    settings: dict

# ─── AUTH ENDPOINTS ───────────────────────────────────────────
@api.post("/auth/login")
async def login(body: LoginInput, response: Response):
    email = body.email.strip().lower()
    user = await db.users.find_one({"email": email}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")
    if not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    access_token = create_access_token(user["id"], user["role"])
    refresh_token = create_refresh_token(user["id"])
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    safe_user = {k: v for k, v in user.items() if k != "password_hash"}
    return api_response(data={"user": safe_user, "access_token": access_token}, message="Login successful")

@api.get("/auth/me")
async def get_me(user: dict = Depends(get_current_user)):
    return api_response(data=user)

@api.post("/auth/logout")
async def logout(response: Response):
    response.delete_cookie("access_token", path="/")
    response.delete_cookie("refresh_token", path="/")
    return api_response(message="Logged out successfully")

@api.post("/auth/refresh")
async def refresh_token(request: Request, response: Response):
    token = request.cookies.get("refresh_token")
    if not token:
        raise HTTPException(status_code=401, detail="No refresh token")
    try:
        payload = jwt.decode(token, JWT_SECRET, algorithms=[JWT_ALGORITHM])
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"id": payload["sub"]}, {"_id": 0})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        access_token = create_access_token(user["id"], user["role"])
        response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
        return api_response(data={"access_token": access_token}, message="Token refreshed")
    except jwt.ExpiredSignatureError:
        raise HTTPException(status_code=401, detail="Refresh token expired")
    except jwt.InvalidTokenError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")

# ─── CONFIG ENDPOINT ──────────────────────────────────────────
@api.get("/config")
async def get_config():
    settings = await db.settings.find({}, {"_id": 0}).to_list(100)
    settings_dict = {s["key"]: s["value"] for s in settings}
    return api_response(data={
        "appName": settings_dict.get("app_name", APP_NAME),
        "appShortName": settings_dict.get("app_short_name", APP_SHORT_NAME),
        "logoUrl": settings_dict.get("logo_url", ""),
        "primaryColor": settings_dict.get("primary_color", APP_PRIMARY_COLOR),
        "phone": settings_dict.get("phone", "+91 98765 43210"),
        "email": settings_dict.get("contact_email", "info@lakshyadefence.com"),
        "address": settings_dict.get("address", "Jalgaon, Maharashtra, India"),
        "announcement": settings_dict.get("announcement", ""),
    })

# ─── STUDENT ENDPOINTS ───────────────────────────────────────
async def generate_student_code():
    year = datetime.now().year
    count = await db.students.count_documents({"student_code": {"$regex": f"^{APP_STUDENT_ID_PREFIX}-{year}"}})
    return f"{APP_STUDENT_ID_PREFIX}-{year}-{str(count + 1).zfill(3)}"

@api.get("/students")
async def list_students(
    page: int = Query(1, ge=1), limit: int = Query(10, ge=1, le=100),
    search: str = "", course_id: str = "", batch_id: str = "", status: str = "",
    user: dict = Depends(require_roles("super_admin", "admin", "teacher", "accountant"))
):
    query = {}
    if search:
        query["$or"] = [
            {"name": {"$regex": search, "$options": "i"}},
            {"mobile": {"$regex": search, "$options": "i"}},
            {"student_code": {"$regex": search, "$options": "i"}},
            {"email": {"$regex": search, "$options": "i"}},
        ]
    if course_id:
        query["course_id"] = course_id
    if batch_id:
        query["batch_id"] = batch_id
    if status:
        query["enrollment_status"] = status
    rows, pag = await paginate(db.students, query, page, limit)
    return api_response(data=rows, pagination=pag)

@api.get("/students/{student_id}")
async def get_student(student_id: str, user: dict = Depends(require_roles("super_admin", "admin", "teacher", "accountant"))):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        error_response("Student not found", 404)
    fees = await db.fee_payments.find({"student_id": student_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    attendance = await db.attendance.find({"student_id": student_id}, {"_id": 0}).sort("date", -1).to_list(100)
    student["fees"] = fees
    student["attendance"] = attendance
    return api_response(data=student)

@api.post("/students")
async def create_student(body: StudentInput, user: dict = Depends(require_roles("super_admin", "admin"))):
    code = await generate_student_code()
    doc = {
        "id": str_id(), "student_code": code,
        **body.model_dump(),
        "enrollment_status": "active",
        "fee_status": "pending",
        "total_fees": 0, "paid_fees": 0,
        "created_at": now().isoformat(), "updated_at": now().isoformat(),
        "created_by": user["id"],
    }
    # Look up course fee
    if body.course_id:
        course = await db.courses.find_one({"id": body.course_id}, {"_id": 0})
        if course:
            doc["total_fees"] = course.get("fee_amount", 0)
    await db.students.insert_one(doc)
    doc.pop("_id", None)
    # Auto-create student user account for portal login
    existing_user = await db.users.find_one({"email": body.mobile})
    if not existing_user and body.mobile:
        student_user = {
            "id": doc["id"], "email": body.mobile, "name": body.name,
            "mobile": body.mobile, "role": "student", "student_id": doc["id"],
            "password_hash": hash_password(body.mobile),
            "created_at": now().isoformat(),
        }
        try:
            await db.users.insert_one(student_user)
        except Exception:
            pass
    return api_response(data=doc, message="Student created successfully")

@api.put("/students/{student_id}")
async def update_student(student_id: str, body: StudentInput, user: dict = Depends(require_roles("super_admin", "admin"))):
    update = {**body.model_dump(), "updated_at": now().isoformat()}
    result = await db.students.update_one({"id": student_id}, {"$set": update})
    if result.matched_count == 0:
        error_response("Student not found", 404)
    updated = await db.students.find_one({"id": student_id}, {"_id": 0})
    return api_response(data=updated, message="Student updated successfully")

@api.delete("/students/{student_id}")
async def delete_student(student_id: str, user: dict = Depends(require_roles("super_admin", "admin"))):
    result = await db.students.delete_one({"id": student_id})
    if result.deleted_count == 0:
        error_response("Student not found", 404)
    return api_response(message="Student deleted successfully")

@api.get("/students/{student_id}/fee-status")
async def get_student_fee_status(student_id: str, user: dict = Depends(require_roles("super_admin", "admin", "accountant"))):
    student = await db.students.find_one({"id": student_id}, {"_id": 0})
    if not student:
        error_response("Student not found", 404)
    payments = await db.fee_payments.find({"student_id": student_id}, {"_id": 0}).sort("created_at", -1).to_list(100)
    total = student.get("total_fees", 0)
    paid = sum(p.get("amount", 0) for p in payments)
    return api_response(data={"total_fees": total, "paid_fees": paid, "balance": total - paid, "payments": payments})

# ─── COURSE ENDPOINTS ─────────────────────────────────────────
@api.get("/courses")
async def list_courses(page: int = Query(1, ge=1), limit: int = Query(50, ge=1, le=100), category: str = ""):
    query = {}
    if category:
        query["category"] = category
    rows, pag = await paginate(db.courses, query, page, limit, "name", 1)
    return api_response(data=rows, pagination=pag)

@api.get("/courses/public")
async def list_public_courses():
    courses = await db.courses.find({"is_active": True}, {"_id": 0}).sort("name", 1).to_list(100)
    return api_response(data=courses)

@api.get("/courses/{course_id}")
async def get_course(course_id: str):
    course = await db.courses.find_one({"id": course_id}, {"_id": 0})
    if not course:
        error_response("Course not found", 404)
    return api_response(data=course)

@api.post("/courses")
async def create_course(body: CourseInput, user: dict = Depends(require_roles("super_admin", "admin"))):
    slug = body.slug or re.sub(r'[^a-z0-9]+', '-', body.name.lower()).strip('-')
    doc = {"id": str_id(), **body.model_dump(), "slug": slug, "created_at": now().isoformat(), "updated_at": now().isoformat(), "created_by": user["id"]}
    await db.courses.insert_one(doc)
    doc.pop("_id", None)
    return api_response(data=doc, message="Course created successfully")

@api.put("/courses/{course_id}")
async def update_course(course_id: str, body: CourseInput, user: dict = Depends(require_roles("super_admin", "admin"))):
    update = {**body.model_dump(), "updated_at": now().isoformat()}
    result = await db.courses.update_one({"id": course_id}, {"$set": update})
    if result.matched_count == 0:
        error_response("Course not found", 404)
    updated = await db.courses.find_one({"id": course_id}, {"_id": 0})
    return api_response(data=updated, message="Course updated successfully")

@api.delete("/courses/{course_id}")
async def delete_course(course_id: str, user: dict = Depends(require_roles("super_admin", "admin"))):
    result = await db.courses.delete_one({"id": course_id})
    if result.deleted_count == 0:
        error_response("Course not found", 404)
    return api_response(message="Course deleted successfully")

# ─── BATCH ENDPOINTS ──────────────────────────────────────────
@api.get("/batches")
async def list_batches(
    page: int = Query(1, ge=1), limit: int = Query(50, ge=1, le=100),
    course_id: str = "",
    user: dict = Depends(require_roles("super_admin", "admin", "teacher"))
):
    query = {}
    if course_id:
        query["course_id"] = course_id
    rows, pag = await paginate(db.batches, query, page, limit, "name", 1)
    return api_response(data=rows, pagination=pag)

@api.get("/batches/{batch_id}")
async def get_batch(batch_id: str, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    batch = await db.batches.find_one({"id": batch_id}, {"_id": 0})
    if not batch:
        error_response("Batch not found", 404)
    students = await db.students.find({"batch_id": batch_id}, {"_id": 0}).to_list(200)
    batch["students"] = students
    return api_response(data=batch)

@api.post("/batches")
async def create_batch(body: BatchInput, user: dict = Depends(require_roles("super_admin", "admin"))):
    doc = {"id": str_id(), **body.model_dump(), "enrolled_count": 0, "created_at": now().isoformat(), "updated_at": now().isoformat(), "created_by": user["id"]}
    await db.batches.insert_one(doc)
    doc.pop("_id", None)
    return api_response(data=doc, message="Batch created successfully")

@api.put("/batches/{batch_id}")
async def update_batch(batch_id: str, body: BatchInput, user: dict = Depends(require_roles("super_admin", "admin"))):
    update = {**body.model_dump(), "updated_at": now().isoformat()}
    result = await db.batches.update_one({"id": batch_id}, {"$set": update})
    if result.matched_count == 0:
        error_response("Batch not found", 404)
    updated = await db.batches.find_one({"id": batch_id}, {"_id": 0})
    return api_response(data=updated, message="Batch updated successfully")

@api.delete("/batches/{batch_id}")
async def delete_batch(batch_id: str, user: dict = Depends(require_roles("super_admin", "admin"))):
    result = await db.batches.delete_one({"id": batch_id})
    if result.deleted_count == 0:
        error_response("Batch not found", 404)
    return api_response(message="Batch deleted successfully")

# ─── ENROLLMENT ENDPOINTS ─────────────────────────────────────
@api.post("/enrollments")
async def enroll_student(student_id: str = "", batch_id: str = "", user: dict = Depends(require_roles("super_admin", "admin"))):
    batch = await db.batches.find_one({"id": batch_id}, {"_id": 0})
    if not batch:
        error_response("Batch not found", 404)
    if batch.get("enrolled_count", 0) >= batch.get("capacity", 30):
        error_response("Batch is full")
    await db.students.update_one({"id": student_id}, {"$set": {"batch_id": batch_id, "enrollment_status": "active"}})
    await db.batches.update_one({"id": batch_id}, {"$inc": {"enrolled_count": 1}})
    enrollment = {"id": str_id(), "student_id": student_id, "batch_id": batch_id, "status": "active", "enrolled_at": now().isoformat()}
    await db.enrollments.insert_one(enrollment)
    enrollment.pop("_id", None)
    return api_response(data=enrollment, message="Student enrolled successfully")

# ─── FEE PAYMENT ENDPOINTS ────────────────────────────────────
async def generate_receipt_number():
    count = await db.fee_payments.count_documents({})
    return f"{APP_RECEIPT_PREFIX}-{str(count + 1).zfill(5)}"

@api.get("/fees/payments")
async def list_fee_payments(
    page: int = Query(1, ge=1), limit: int = Query(10, ge=1, le=100),
    student_id: str = "",
    user: dict = Depends(require_roles("super_admin", "admin", "accountant"))
):
    query = {}
    if student_id:
        query["student_id"] = student_id
    rows, pag = await paginate(db.fee_payments, query, page, limit)
    return api_response(data=rows, pagination=pag)

@api.post("/fees/collect")
async def collect_fee(body: FeePaymentInput, user: dict = Depends(require_roles("super_admin", "admin", "accountant"))):
    student = await db.students.find_one({"id": body.student_id}, {"_id": 0})
    if not student:
        error_response("Student not found", 404)
    receipt_no = await generate_receipt_number()
    payment = {
        "id": str_id(), "receipt_number": receipt_no,
        "student_id": body.student_id, "student_name": student.get("name", ""),
        "student_code": student.get("student_code", ""),
        "amount": body.amount, "payment_method": body.payment_method,
        "notes": body.notes, "status": "completed",
        "created_at": now().isoformat(), "created_by": user["id"],
    }
    await db.fee_payments.insert_one(payment)
    payment.pop("_id", None)
    # Update student paid fees
    new_paid = student.get("paid_fees", 0) + body.amount
    total = student.get("total_fees", 0)
    fee_status = "paid" if new_paid >= total else ("partial" if new_paid > 0 else "pending")
    await db.students.update_one({"id": body.student_id}, {"$set": {"paid_fees": new_paid, "fee_status": fee_status}})
    return api_response(data=payment, message="Payment recorded successfully")

@api.get("/fees/defaulters")
async def get_fee_defaulters(user: dict = Depends(require_roles("super_admin", "admin", "accountant"))):
    defaulters = await db.students.find(
        {"$expr": {"$gt": ["$total_fees", "$paid_fees"]}, "enrollment_status": "active"},
        {"_id": 0}
    ).to_list(500)
    return api_response(data=defaulters)

@api.get("/fees/daily-collection")
async def daily_collection(date: str = "", user: dict = Depends(require_roles("super_admin", "admin", "accountant"))):
    target = date or now().strftime("%Y-%m-%d")
    payments = await db.fee_payments.find(
        {"created_at": {"$regex": f"^{target}"}},
        {"_id": 0}
    ).to_list(500)
    total = sum(p.get("amount", 0) for p in payments)
    return api_response(data={"date": target, "total_collected": total, "payments": payments, "count": len(payments)})

@api.get("/fees/monthly-summary")
async def monthly_summary(user: dict = Depends(require_roles("super_admin", "admin", "accountant"))):
    # Last 12 months summary
    summaries = []
    for i in range(12):
        d = now() - timedelta(days=30 * i)
        month_str = d.strftime("%Y-%m")
        payments = await db.fee_payments.find({"created_at": {"$regex": f"^{month_str}"}}, {"_id": 0}).to_list(1000)
        total = sum(p.get("amount", 0) for p in payments)
        summaries.append({"month": month_str, "total": total, "count": len(payments)})
    return api_response(data=summaries)

# ─── ATTENDANCE ENDPOINTS ─────────────────────────────────────
@api.post("/attendance/mark")
async def mark_attendance(body: AttendanceInput, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    saved = []
    for rec in body.records:
        doc = {
            "id": str_id(), "batch_id": body.batch_id, "date": body.date,
            "student_id": rec.get("student_id"), "status": rec.get("status", "present"),
            "marked_by": user["id"], "created_at": now().isoformat(),
        }
        await db.attendance.update_one(
            {"batch_id": body.batch_id, "date": body.date, "student_id": rec.get("student_id")},
            {"$set": doc}, upsert=True
        )
        doc.pop("_id", None)
        saved.append(doc)
    return api_response(data=saved, message=f"Attendance marked for {len(saved)} students")

@api.get("/attendance/batch/{batch_id}")
async def get_batch_attendance(
    batch_id: str, date: str = "",
    user: dict = Depends(require_roles("super_admin", "admin", "teacher"))
):
    query = {"batch_id": batch_id}
    if date:
        query["date"] = date
    records = await db.attendance.find(query, {"_id": 0}).sort("date", -1).to_list(1000)
    return api_response(data=records)

@api.get("/attendance/student/{student_id}")
async def get_student_attendance(
    student_id: str,
    user: dict = Depends(require_roles("super_admin", "admin", "teacher", "student"))
):
    records = await db.attendance.find({"student_id": student_id}, {"_id": 0}).sort("date", -1).to_list(365)
    total = len(records)
    present = sum(1 for r in records if r.get("status") == "present")
    percentage = round((present / total) * 100, 1) if total > 0 else 0
    return api_response(data={"records": records, "total_days": total, "present_days": present, "percentage": percentage})

@api.get("/attendance/low-alerts")
async def low_attendance_alerts(user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    students = await db.students.find({"enrollment_status": "active"}, {"_id": 0}).to_list(500)
    alerts = []
    for s in students:
        records = await db.attendance.find({"student_id": s["id"]}, {"_id": 0}).to_list(365)
        total = len(records)
        present = sum(1 for r in records if r.get("status") == "present")
        pct = round((present / total) * 100, 1) if total > 0 else 0
        if pct < 75 and total > 0:
            alerts.append({"student": s, "attendance_percentage": pct, "total_days": total, "present_days": present})
    return api_response(data=alerts)

# ─── ALUMNI / SUCCESS WALL ENDPOINTS ──────────────────────────
@api.get("/alumni/public")
async def public_alumni():
    alumni = await db.alumni.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return api_response(data=alumni)

@api.get("/alumni")
async def list_alumni(page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=100), user: dict = Depends(require_roles("super_admin", "admin"))):
    rows, pag = await paginate(db.alumni, {}, page, limit)
    return api_response(data=rows, pagination=pag)

@api.post("/alumni")
async def create_alumni(body: AlumniInput, user: dict = Depends(require_roles("super_admin", "admin"))):
    doc = {"id": str_id(), **body.model_dump(), "created_at": now().isoformat(), "created_by": user["id"]}
    await db.alumni.insert_one(doc)
    doc.pop("_id", None)
    return api_response(data=doc, message="Alumni record created successfully")

@api.put("/alumni/{alumni_id}")
async def update_alumni(alumni_id: str, body: AlumniInput, user: dict = Depends(require_roles("super_admin", "admin"))):
    update = {**body.model_dump(), "updated_at": now().isoformat()}
    await db.alumni.update_one({"id": alumni_id}, {"$set": update})
    updated = await db.alumni.find_one({"id": alumni_id}, {"_id": 0})
    return api_response(data=updated, message="Alumni record updated")

@api.delete("/alumni/{alumni_id}")
async def delete_alumni(alumni_id: str, user: dict = Depends(require_roles("super_admin", "admin"))):
    await db.alumni.delete_one({"id": alumni_id})
    return api_response(message="Alumni record deleted")

# ─── LEADS / CRM ENDPOINTS ────────────────────────────────────
@api.get("/leads")
async def list_leads(
    page: int = Query(1, ge=1), limit: int = Query(10, ge=1, le=100),
    status: str = "",
    user: dict = Depends(require_roles("super_admin", "admin"))
):
    query = {}
    if status:
        query["status"] = status
    rows, pag = await paginate(db.leads, query, page, limit)
    return api_response(data=rows, pagination=pag)

@api.post("/leads")
async def create_lead(body: LeadInput):
    doc = {"id": str_id(), **body.model_dump(), "status": "new", "created_at": now().isoformat()}
    await db.leads.insert_one(doc)
    doc.pop("_id", None)
    return api_response(data=doc, message="Inquiry submitted successfully")

@api.put("/leads/{lead_id}")
async def update_lead(lead_id: str, status: str = "", notes: str = "", user: dict = Depends(require_roles("super_admin", "admin"))):
    update = {"updated_at": now().isoformat()}
    if status:
        update["status"] = status
    if notes:
        update["notes"] = notes
    await db.leads.update_one({"id": lead_id}, {"$set": update})
    updated = await db.leads.find_one({"id": lead_id}, {"_id": 0})
    return api_response(data=updated, message="Lead updated")

@api.delete("/leads/{lead_id}")
async def delete_lead(lead_id: str, user: dict = Depends(require_roles("super_admin", "admin"))):
    await db.leads.delete_one({"id": lead_id})
    return api_response(message="Lead deleted")

# ─── ANALYTICS ENDPOINTS ──────────────────────────────────────
@api.get("/analytics/dashboard")
async def dashboard_analytics(user: dict = Depends(require_roles("super_admin", "admin", "teacher", "accountant"))):
    total_students = await db.students.count_documents({"enrollment_status": "active"})
    total_courses = await db.courses.count_documents({"is_active": True})
    active_batches = await db.batches.count_documents({})
    total_alumni = await db.alumni.count_documents({})
    pending_leads = await db.leads.count_documents({"status": "new"})
    # Today's revenue
    today = now().strftime("%Y-%m-%d")
    today_payments = await db.fee_payments.find({"created_at": {"$regex": f"^{today}"}}, {"_id": 0}).to_list(500)
    today_revenue = sum(p.get("amount", 0) for p in today_payments)
    # Today's attendance
    today_attendance = await db.attendance.find({"date": today}, {"_id": 0}).to_list(1000)
    total_marked = len(today_attendance)
    present_today = sum(1 for r in today_attendance if r.get("status") == "present")
    attendance_pct = round((present_today / total_marked) * 100, 1) if total_marked > 0 else 0
    # Total revenue
    all_payments = await db.fee_payments.find({}, {"_id": 0, "amount": 1}).to_list(10000)
    total_revenue = sum(p.get("amount", 0) for p in all_payments)
    # Monthly revenue for chart (last 6 months)
    monthly_revenue = []
    for i in range(6):
        d = now() - timedelta(days=30 * i)
        month_str = d.strftime("%Y-%m")
        month_payments = await db.fee_payments.find({"created_at": {"$regex": f"^{month_str}"}}, {"_id": 0, "amount": 1}).to_list(1000)
        monthly_revenue.append({"month": d.strftime("%b %Y"), "revenue": sum(p.get("amount", 0) for p in month_payments)})
    monthly_revenue.reverse()
    # Course-wise student count
    courses = await db.courses.find({"is_active": True}, {"_id": 0}).to_list(50)
    course_stats = []
    for c in courses:
        count = await db.students.count_documents({"course_id": c["id"], "enrollment_status": "active"})
        if count > 0:
            course_stats.append({"name": c["name"], "students": count})
    # Recent activity
    recent_students = await db.students.find({}, {"_id": 0, "name": 1, "student_code": 1, "created_at": 1}).sort("created_at", -1).limit(5).to_list(5)
    recent_payments = await db.fee_payments.find({}, {"_id": 0}).sort("created_at", -1).limit(5).to_list(5)
    return api_response(data={
        "total_students": total_students, "total_courses": total_courses,
        "active_batches": active_batches, "total_alumni": total_alumni,
        "pending_leads": pending_leads, "today_revenue": today_revenue,
        "total_revenue": total_revenue, "attendance_today": attendance_pct,
        "monthly_revenue": monthly_revenue, "course_stats": course_stats,
        "recent_students": recent_students, "recent_payments": recent_payments,
    })

@api.get("/analytics/enrollment-trends")
async def enrollment_trends(user: dict = Depends(require_roles("super_admin", "admin"))):
    trends = []
    for i in range(6):
        d = now() - timedelta(days=30 * i)
        month_str = d.strftime("%Y-%m")
        count = await db.students.count_documents({"created_at": {"$regex": f"^{month_str}"}})
        trends.append({"month": d.strftime("%b %Y"), "enrollments": count})
    trends.reverse()
    return api_response(data=trends)

# ─── SETTINGS ENDPOINTS ───────────────────────────────────────
@api.get("/settings")
async def get_settings(user: dict = Depends(require_roles("super_admin", "admin"))):
    settings = await db.settings.find({}, {"_id": 0}).to_list(100)
    return api_response(data={s["key"]: s["value"] for s in settings})

@api.get("/settings/public")
async def get_public_settings():
    settings = await db.settings.find({}, {"_id": 0}).to_list(100)
    safe_keys = ["app_name", "app_short_name", "logo_url", "primary_color", "phone", "contact_email", "address", "announcement", "social_facebook", "social_instagram", "social_youtube", "social_whatsapp"]
    return api_response(data={s["key"]: s["value"] for s in settings if s["key"] in safe_keys})

@api.patch("/settings")
async def update_settings(body: SettingsInput, user: dict = Depends(require_roles("super_admin"))):
    for key, value in body.settings.items():
        await db.settings.update_one({"key": key}, {"$set": {"key": key, "value": value, "updated_at": now().isoformat()}}, upsert=True)
    return api_response(message="Settings updated successfully")

# ─── TEACHERS ENDPOINTS (basic) ───────────────────────────────
class TeacherInput(BaseModel):
    name: str
    mobile: str
    email: Optional[str] = ""
    subject: Optional[str] = ""
    qualification: Optional[str] = ""
    photo_url: Optional[str] = ""

@api.get("/teachers")
async def list_teachers(user: dict = Depends(require_roles("super_admin", "admin"))):
    teachers = await db.users.find({"role": "teacher"}, {"_id": 0, "password_hash": 0}).to_list(100)
    return api_response(data=teachers)

@api.post("/teachers")
async def create_teacher(body: TeacherInput, user: dict = Depends(require_roles("super_admin", "admin"))):
    doc = {
        "id": str_id(), "name": body.name, "email": body.email, "mobile": body.mobile,
        "subject": body.subject, "qualification": body.qualification, "photo_url": body.photo_url,
        "role": "teacher", "password_hash": hash_password("Teacher@123"),
        "created_at": now().isoformat(), "created_by": user["id"],
    }
    await db.users.insert_one(doc)
    doc.pop("_id", None)
    doc.pop("password_hash", None)
    return api_response(data=doc, message="Teacher created successfully")

# ─── EXAM ENGINE ──────────────────────────────────────────────
class QuestionInput(BaseModel):
    text: str
    option_a: str
    option_b: str
    option_c: str
    option_d: str
    correct_option: str  # a, b, c, d
    marks: Optional[float] = 1
    negative_marks: Optional[float] = 0
    difficulty: Optional[str] = "medium"
    subject: Optional[str] = ""
    topic: Optional[str] = ""

class ExamInput(BaseModel):
    title: str
    exam_type: Optional[str] = "mock_exam"
    batch_id: Optional[str] = ""
    duration_minutes: Optional[int] = 60
    total_marks: Optional[float] = 0
    passing_marks: Optional[float] = 0
    question_ids: Optional[List[str]] = []
    is_active: Optional[bool] = True
    scheduled_date: Optional[str] = ""

class ExamSubmissionInput(BaseModel):
    answers: dict  # {question_id: selected_option}

# Question Bank CRUD
@api.get("/questions")
async def list_questions(
    page: int = Query(1, ge=1), limit: int = Query(20, ge=1, le=100),
    subject: str = "", difficulty: str = "",
    user: dict = Depends(require_roles("super_admin", "admin", "teacher"))
):
    query = {}
    if subject:
        query["subject"] = {"$regex": subject, "$options": "i"}
    if difficulty:
        query["difficulty"] = difficulty
    rows, pag = await paginate(db.questions, query, page, limit, "created_at", -1)
    return api_response(data=rows, pagination=pag)

@api.post("/questions")
async def create_question(body: QuestionInput, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    doc = {"id": str_id(), **body.model_dump(), "created_at": now().isoformat(), "created_by": user["id"]}
    await db.questions.insert_one(doc)
    doc.pop("_id", None)
    return api_response(data=doc, message="Question created")

@api.post("/questions/bulk")
async def bulk_create_questions(questions: List[QuestionInput], user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    docs = []
    for q in questions:
        doc = {"id": str_id(), **q.model_dump(), "created_at": now().isoformat(), "created_by": user["id"]}
        docs.append(doc)
    if docs:
        await db.questions.insert_many(docs)
    return api_response(data={"count": len(docs)}, message=f"{len(docs)} questions created")

@api.put("/questions/{qid}")
async def update_question(qid: str, body: QuestionInput, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    await db.questions.update_one({"id": qid}, {"$set": {**body.model_dump(), "updated_at": now().isoformat()}})
    updated = await db.questions.find_one({"id": qid}, {"_id": 0})
    return api_response(data=updated, message="Question updated")

@api.delete("/questions/{qid}")
async def delete_question(qid: str, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    await db.questions.delete_one({"id": qid})
    return api_response(message="Question deleted")

# Exam CRUD
@api.get("/exams")
async def list_exams(user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    exams = await db.exams.find({}, {"_id": 0}).sort("created_at", -1).to_list(100)
    return api_response(data=exams)

@api.get("/exams/{exam_id}")
async def get_exam(exam_id: str, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    questions = []
    for qid in exam.get("question_ids", []):
        q = await db.questions.find_one({"id": qid}, {"_id": 0})
        if q:
            questions.append(q)
    exam["questions"] = questions
    submissions = await db.exam_submissions.find({"exam_id": exam_id}, {"_id": 0}).to_list(500)
    exam["submissions_count"] = len(submissions)
    return api_response(data=exam)

@api.post("/exams")
async def create_exam(body: ExamInput, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    total_marks = body.total_marks
    if body.question_ids and total_marks == 0:
        for qid in body.question_ids:
            q = await db.questions.find_one({"id": qid}, {"_id": 0})
            if q:
                total_marks += q.get("marks", 1)
    doc = {
        "id": str_id(), **body.model_dump(), "total_marks": total_marks,
        "status": "scheduled", "created_at": now().isoformat(), "created_by": user["id"],
    }
    await db.exams.insert_one(doc)
    doc.pop("_id", None)
    return api_response(data=doc, message="Exam created")

@api.put("/exams/{exam_id}")
async def update_exam(exam_id: str, body: ExamInput, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    await db.exams.update_one({"id": exam_id}, {"$set": {**body.model_dump(), "updated_at": now().isoformat()}})
    updated = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    return api_response(data=updated, message="Exam updated")

@api.delete("/exams/{exam_id}")
async def delete_exam(exam_id: str, user: dict = Depends(require_roles("super_admin", "admin"))):
    await db.exams.delete_one({"id": exam_id})
    await db.exam_submissions.delete_many({"exam_id": exam_id})
    return api_response(message="Exam deleted")

# Take Exam (student facing)
@api.get("/exams/{exam_id}/take")
async def take_exam(exam_id: str, user: dict = Depends(get_current_user)):
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    existing = await db.exam_submissions.find_one({"exam_id": exam_id, "student_id": user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Already submitted this exam")
    questions = []
    for qid in exam.get("question_ids", []):
        q = await db.questions.find_one({"id": qid}, {"_id": 0})
        if q:
            safe_q = {k: v for k, v in q.items() if k != "correct_option"}
            questions.append(safe_q)
    return api_response(data={"exam": exam, "questions": questions})

@api.post("/exams/{exam_id}/submit")
async def submit_exam(exam_id: str, body: ExamSubmissionInput, user: dict = Depends(get_current_user)):
    exam = await db.exams.find_one({"id": exam_id}, {"_id": 0})
    if not exam:
        raise HTTPException(status_code=404, detail="Exam not found")
    existing = await db.exam_submissions.find_one({"exam_id": exam_id, "student_id": user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Already submitted")
    # Auto-grade
    total_score = 0
    correct_count = 0
    wrong_count = 0
    unanswered = 0
    details = []
    for qid in exam.get("question_ids", []):
        q = await db.questions.find_one({"id": qid}, {"_id": 0})
        if not q:
            continue
        student_answer = body.answers.get(qid, "")
        is_correct = student_answer == q.get("correct_option", "")
        marks_earned = 0
        if student_answer:
            if is_correct:
                marks_earned = q.get("marks", 1)
                correct_count += 1
            else:
                marks_earned = -q.get("negative_marks", 0)
                wrong_count += 1
        else:
            unanswered += 1
        total_score += marks_earned
        details.append({"question_id": qid, "student_answer": student_answer, "correct_answer": q.get("correct_option"), "is_correct": is_correct, "marks_earned": marks_earned, "subject": q.get("subject", "")})
    student = await db.students.find_one({"id": user.get("student_id", user["id"])}, {"_id": 0})
    submission = {
        "id": str_id(), "exam_id": exam_id, "student_id": user["id"],
        "student_name": user.get("name", student.get("name", "") if student else ""),
        "answers": body.answers, "total_score": max(0, total_score),
        "correct_count": correct_count, "wrong_count": wrong_count, "unanswered": unanswered,
        "total_marks": exam.get("total_marks", 0),
        "percentage": round((max(0, total_score) / exam.get("total_marks", 1)) * 100, 1),
        "passed": max(0, total_score) >= exam.get("passing_marks", 0),
        "details": details, "submitted_at": now().isoformat(),
    }
    await db.exam_submissions.insert_one(submission)
    submission.pop("_id", None)
    return api_response(data=submission, message="Exam submitted and graded")

@api.get("/exams/{exam_id}/results")
async def exam_results(exam_id: str, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    submissions = await db.exam_submissions.find({"exam_id": exam_id}, {"_id": 0}).sort("total_score", -1).to_list(500)
    for i, s in enumerate(submissions):
        s["rank"] = i + 1
    return api_response(data=submissions)

@api.get("/exams/{exam_id}/result/{student_id}")
async def student_exam_result(exam_id: str, student_id: str, user: dict = Depends(get_current_user)):
    submission = await db.exam_submissions.find_one({"exam_id": exam_id, "student_id": student_id}, {"_id": 0})
    if not submission:
        raise HTTPException(status_code=404, detail="Result not found")
    return api_response(data=submission)

# ─── DPS / DAILY PRACTICE ─────────────────────────────────────
class DPSInput(BaseModel):
    title: str
    subject: Optional[str] = ""
    batch_id: Optional[str] = ""
    question_ids: Optional[List[str]] = []
    date: Optional[str] = ""

class DPSSubmitInput(BaseModel):
    answers: dict

@api.get("/dps")
async def list_dps(user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    sessions = await db.dps_sessions.find({}, {"_id": 0}).sort("date", -1).to_list(100)
    return api_response(data=sessions)

@api.post("/dps")
async def create_dps(body: DPSInput, user: dict = Depends(require_roles("super_admin", "admin", "teacher"))):
    date_str = body.date or now().strftime("%Y-%m-%d")
    doc = {
        "id": str_id(), **body.model_dump(), "date": date_str,
        "submissions_count": 0, "created_at": now().isoformat(), "created_by": user["id"],
    }
    await db.dps_sessions.insert_one(doc)
    doc.pop("_id", None)
    return api_response(data=doc, message="DPS session created")

@api.delete("/dps/{dps_id}")
async def delete_dps(dps_id: str, user: dict = Depends(require_roles("super_admin", "admin"))):
    await db.dps_sessions.delete_one({"id": dps_id})
    return api_response(message="DPS deleted")

@api.get("/dps/today")
async def today_dps(user: dict = Depends(get_current_user)):
    today = now().strftime("%Y-%m-%d")
    session = await db.dps_sessions.find_one({"date": today}, {"_id": 0})
    if not session:
        return api_response(data=None, message="No DPS today")
    questions = []
    for qid in session.get("question_ids", []):
        q = await db.questions.find_one({"id": qid}, {"_id": 0})
        if q:
            safe_q = {k: v for k, v in q.items() if k != "correct_option"}
            questions.append(safe_q)
    existing = await db.dps_submissions.find_one({"dps_id": session["id"], "student_id": user["id"]})
    session["questions"] = questions
    session["already_submitted"] = existing is not None
    if existing:
        existing.pop("_id", None)
        session["my_submission"] = existing
    return api_response(data=session)

@api.post("/dps/{dps_id}/submit")
async def submit_dps(dps_id: str, body: DPSSubmitInput, user: dict = Depends(get_current_user)):
    session = await db.dps_sessions.find_one({"id": dps_id}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=404, detail="DPS not found")
    existing = await db.dps_submissions.find_one({"dps_id": dps_id, "student_id": user["id"]})
    if existing:
        raise HTTPException(status_code=400, detail="Already submitted today's DPS")
    total_score = 0
    correct_count = 0
    total_questions = len(session.get("question_ids", []))
    for qid in session.get("question_ids", []):
        q = await db.questions.find_one({"id": qid}, {"_id": 0})
        if not q:
            continue
        if body.answers.get(qid) == q.get("correct_option"):
            total_score += q.get("marks", 1)
            correct_count += 1
    submission = {
        "id": str_id(), "dps_id": dps_id, "student_id": user["id"],
        "student_name": user.get("name", ""),
        "answers": body.answers, "score": total_score,
        "correct_count": correct_count, "total_questions": total_questions,
        "percentage": round((correct_count / total_questions) * 100, 1) if total_questions > 0 else 0,
        "submitted_at": now().isoformat(),
    }
    await db.dps_submissions.insert_one(submission)
    submission.pop("_id", None)
    await db.dps_sessions.update_one({"id": dps_id}, {"$inc": {"submissions_count": 1}})
    # Update streak
    await update_streak(user["id"])
    return api_response(data=submission, message="DPS submitted")

async def update_streak(student_id):
    submissions = await db.dps_submissions.find({"student_id": student_id}, {"_id": 0}).sort("submitted_at", -1).to_list(100)
    dates = sorted(set(s["submitted_at"][:10] for s in submissions), reverse=True)
    streak = 0
    today = now().strftime("%Y-%m-%d")
    check_date = today
    for d in dates:
        if d == check_date:
            streak += 1
            check_date = (datetime.strptime(check_date, "%Y-%m-%d") - timedelta(days=1)).strftime("%Y-%m-%d")
        else:
            break
    await db.dps_streaks.update_one(
        {"student_id": student_id},
        {"$set": {"student_id": student_id, "current_streak": streak, "last_date": today}},
        upsert=True
    )

@api.get("/dps/leaderboard/{batch_id}")
async def dps_leaderboard(batch_id: str):
    students = await db.students.find({"batch_id": batch_id}, {"_id": 0, "id": 1, "name": 1, "student_code": 1}).to_list(200)
    board = []
    for s in students:
        subs = await db.dps_submissions.find({"student_id": s["id"]}, {"_id": 0, "score": 1, "percentage": 1}).to_list(100)
        total_score = sum(sub.get("score", 0) for sub in subs)
        avg_pct = round(sum(sub.get("percentage", 0) for sub in subs) / len(subs), 1) if subs else 0
        streak_doc = await db.dps_streaks.find_one({"student_id": s["id"]}, {"_id": 0})
        board.append({
            "student_id": s["id"], "name": s["name"], "student_code": s.get("student_code", ""),
            "total_score": total_score, "average_percentage": avg_pct,
            "attempts": len(subs), "current_streak": streak_doc.get("current_streak", 0) if streak_doc else 0,
        })
    board.sort(key=lambda x: x["total_score"], reverse=True)
    for i, b in enumerate(board):
        b["rank"] = i + 1
    return api_response(data=board)

@api.get("/dps/streak/{student_id}")
async def get_streak(student_id: str):
    streak = await db.dps_streaks.find_one({"student_id": student_id}, {"_id": 0})
    return api_response(data=streak or {"current_streak": 0})

# ─── STUDENT PORTAL ENDPOINTS ─────────────────────────────────
@api.post("/student-portal/login")
async def student_login(body: LoginInput, response: Response):
    # Students login with mobile number as email and mobile as password (or set password)
    mobile = body.email.strip()
    user = await db.users.find_one({"$or": [{"email": mobile}, {"mobile": mobile}], "role": "student"}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="Student not found. Contact admin.")
    if not verify_password(body.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    access_token = create_access_token(user["id"], user["role"])
    refresh_token = create_refresh_token(user["id"])
    response.set_cookie(key="access_token", value=access_token, httponly=True, secure=False, samesite="lax", max_age=86400, path="/")
    response.set_cookie(key="refresh_token", value=refresh_token, httponly=True, secure=False, samesite="lax", max_age=604800, path="/")
    safe_user = {k: v for k, v in user.items() if k != "password_hash"}
    return api_response(data={"user": safe_user, "access_token": access_token}, message="Login successful")

@api.get("/student-portal/profile")
async def student_profile(user: dict = Depends(get_current_user)):
    sid = user.get("student_id", user["id"])
    student = await db.students.find_one({"id": sid}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student profile not found")
    return api_response(data=student)

@api.get("/student-portal/dashboard")
async def student_dashboard(user: dict = Depends(get_current_user)):
    sid = user.get("student_id", user["id"])
    student = await db.students.find_one({"id": sid}, {"_id": 0})
    if not student:
        raise HTTPException(status_code=404, detail="Student not found")
    # Attendance summary
    att_records = await db.attendance.find({"student_id": sid}, {"_id": 0}).to_list(365)
    total_days = len(att_records)
    present = sum(1 for r in att_records if r.get("status") == "present")
    att_pct = round((present / total_days) * 100, 1) if total_days > 0 else 0
    # Fee summary
    payments = await db.fee_payments.find({"student_id": sid}, {"_id": 0}).to_list(100)
    total_paid = sum(p.get("amount", 0) for p in payments)
    # Recent exam results
    results = await db.exam_submissions.find({"student_id": user["id"]}, {"_id": 0}).sort("submitted_at", -1).limit(5).to_list(5)
    # DPS streak
    streak = await db.dps_streaks.find_one({"student_id": user["id"]}, {"_id": 0})
    # Upcoming exams
    upcoming_exams = await db.exams.find({"is_active": True, "status": "scheduled"}, {"_id": 0}).sort("scheduled_date", 1).limit(5).to_list(5)
    return api_response(data={
        "student": student,
        "attendance": {"total_days": total_days, "present": present, "percentage": att_pct},
        "fees": {"total": student.get("total_fees", 0), "paid": total_paid, "balance": student.get("total_fees", 0) - total_paid},
        "recent_results": results,
        "dps_streak": streak.get("current_streak", 0) if streak else 0,
        "upcoming_exams": upcoming_exams,
    })

@api.get("/student-portal/attendance")
async def student_attendance_records(user: dict = Depends(get_current_user)):
    sid = user.get("student_id", user["id"])
    records = await db.attendance.find({"student_id": sid}, {"_id": 0}).sort("date", -1).to_list(365)
    total = len(records)
    present = sum(1 for r in records if r.get("status") == "present")
    return api_response(data={"records": records, "total_days": total, "present": present, "percentage": round((present/total)*100, 1) if total > 0 else 0})

@api.get("/student-portal/fees")
async def student_fees(user: dict = Depends(get_current_user)):
    sid = user.get("student_id", user["id"])
    student = await db.students.find_one({"id": sid}, {"_id": 0})
    payments = await db.fee_payments.find({"student_id": sid}, {"_id": 0}).sort("created_at", -1).to_list(100)
    total_paid = sum(p.get("amount", 0) for p in payments)
    return api_response(data={
        "total_fees": student.get("total_fees", 0) if student else 0,
        "paid": total_paid, "balance": (student.get("total_fees", 0) if student else 0) - total_paid,
        "payments": payments,
    })

@api.get("/student-portal/results")
async def student_results(user: dict = Depends(get_current_user)):
    results = await db.exam_submissions.find({"student_id": user["id"]}, {"_id": 0}).sort("submitted_at", -1).to_list(100)
    for r in results:
        exam = await db.exams.find_one({"id": r["exam_id"]}, {"_id": 0, "title": 1, "exam_type": 1})
        r["exam_title"] = exam.get("title", "") if exam else ""
        r["exam_type"] = exam.get("exam_type", "") if exam else ""
    return api_response(data=results)

@api.get("/student-portal/exams")
async def student_available_exams(user: dict = Depends(get_current_user)):
    exams = await db.exams.find({"is_active": True}, {"_id": 0}).sort("scheduled_date", -1).to_list(50)
    for e in exams:
        sub = await db.exam_submissions.find_one({"exam_id": e["id"], "student_id": user["id"]})
        e["already_attempted"] = sub is not None
        if sub:
            sub.pop("_id", None)
            e["my_result"] = {"score": sub.get("total_score"), "percentage": sub.get("percentage"), "passed": sub.get("passed")}
    return api_response(data=exams)

# ─── PDF RECEIPT GENERATION ────────────────────────────────────
from fastapi.responses import StreamingResponse
import io

@api.get("/receipt/{payment_id}/pdf")
async def generate_receipt_pdf(payment_id: str):
    payment = await db.fee_payments.find_one({"id": payment_id}, {"_id": 0})
    if not payment:
        raise HTTPException(status_code=404, detail="Payment not found")
    student = await db.students.find_one({"id": payment.get("student_id")}, {"_id": 0})
    from fpdf import FPDF
    pdf = FPDF()
    pdf.add_page()
    pdf.set_auto_page_break(auto=True, margin=15)
    # Header
    pdf.set_font("Helvetica", "B", 18)
    pdf.cell(0, 12, APP_NAME, ln=True, align="C")
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(0, 6, "Near Bus Stand, Station Road, Jalgaon, Maharashtra 425001", ln=True, align="C")
    pdf.cell(0, 6, "Phone: +91 98765 43210 | Email: info@lakshyadefence.com", ln=True, align="C")
    pdf.ln(5)
    pdf.set_draw_color(29, 100, 60)
    pdf.line(10, pdf.get_y(), 200, pdf.get_y())
    pdf.ln(5)
    # Receipt Title
    pdf.set_font("Helvetica", "B", 14)
    pdf.cell(0, 10, "FEE RECEIPT", ln=True, align="C")
    pdf.ln(3)
    # Receipt Details
    pdf.set_font("Helvetica", "", 11)
    pdf.cell(95, 8, f"Receipt No: {payment.get('receipt_number', '')}", ln=False)
    pdf.cell(95, 8, f"Date: {payment.get('created_at', '')[:10]}", ln=True, align="R")
    pdf.ln(3)
    # Student Info
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "Student Details:", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(95, 7, f"Name: {payment.get('student_name', '')}", ln=False)
    pdf.cell(95, 7, f"Code: {payment.get('student_code', '')}", ln=True, align="R")
    if student:
        pdf.cell(95, 7, f"Course: {student.get('target_exam', '')}", ln=False)
        pdf.cell(95, 7, f"Mobile: {student.get('mobile', '')}", ln=True, align="R")
    pdf.ln(5)
    # Payment Details
    pdf.set_font("Helvetica", "B", 11)
    pdf.cell(0, 8, "Payment Details:", ln=True)
    pdf.set_font("Helvetica", "", 10)
    pdf.cell(95, 7, f"Amount: Rs {payment.get('amount', 0):,.2f}", ln=False)
    pdf.cell(95, 7, f"Method: {payment.get('payment_method', '').upper()}", ln=True, align="R")
    pdf.cell(0, 7, f"Status: {payment.get('status', 'completed').upper()}", ln=True)
    if payment.get("notes"):
        pdf.cell(0, 7, f"Notes: {payment.get('notes', '')}", ln=True)
    if student:
        total_fees = student.get("total_fees", 0)
        paid_fees = student.get("paid_fees", 0)
        pdf.ln(3)
        pdf.cell(95, 7, f"Total Course Fee: Rs {total_fees:,.2f}", ln=False)
        pdf.cell(95, 7, f"Total Paid: Rs {paid_fees:,.2f}", ln=True, align="R")
        pdf.set_font("Helvetica", "B", 10)
        pdf.cell(0, 7, f"Balance Due: Rs {max(0, total_fees - paid_fees):,.2f}", ln=True, align="R")
    pdf.ln(10)
    pdf.set_draw_color(29, 100, 60)
    pdf.line(10, pdf.get_y(), 200, pdf.get_y())
    pdf.ln(8)
    pdf.set_font("Helvetica", "", 9)
    pdf.cell(0, 6, "This is a computer-generated receipt.", ln=True, align="C")
    pdf.cell(0, 6, f"{APP_NAME} | Jalgaon, Maharashtra", ln=True, align="C")
    # Output
    buf = io.BytesIO()
    pdf.output(buf)
    buf.seek(0)
    filename = f"Receipt-{payment.get('receipt_number', 'unknown')}.pdf"
    return StreamingResponse(buf, media_type="application/pdf", headers={"Content-Disposition": f"attachment; filename={filename}"})

# ─── SEED DATA ────────────────────────────────────────────────
async def seed_data():
    # Seed admin
    admin_email = os.environ.get("ADMIN_EMAIL", "admin@lda.com")
    admin_password = os.environ.get("ADMIN_PASSWORD", "Admin@123")
    existing = await db.users.find_one({"email": admin_email})
    if not existing:
        await db.users.insert_one({
            "id": str_id(), "email": admin_email, "name": "Super Admin",
            "mobile": "9876543210", "role": "super_admin",
            "password_hash": hash_password(admin_password),
            "created_at": now().isoformat(),
        })
        logger.info(f"Admin seeded: {admin_email}")
    elif not verify_password(admin_password, existing.get("password_hash", "")):
        await db.users.update_one({"email": admin_email}, {"$set": {"password_hash": hash_password(admin_password)}})

    # Seed courses
    if await db.courses.count_documents({}) == 0:
        courses = [
            {"name": "Army GD", "slug": "army-gd", "category": "Army", "duration_months": 6, "fee_amount": 25000, "description": "Complete preparation for Indian Army General Duty recruitment including physical fitness, written exam preparation, and interview training.", "is_active": True},
            {"name": "Navy SSR", "slug": "navy-ssr", "category": "Navy", "duration_months": 6, "fee_amount": 28000, "description": "Senior Secondary Recruit course covering aptitude, technical knowledge, and physical training for Indian Navy.", "is_active": True},
            {"name": "CISF", "slug": "cisf", "category": "Paramilitary", "duration_months": 4, "fee_amount": 20000, "description": "Central Industrial Security Force preparation with focus on physical endurance and written exam.", "is_active": True},
            {"name": "BSF", "slug": "bsf", "category": "Paramilitary", "duration_months": 4, "fee_amount": 20000, "description": "Border Security Force preparation covering patrol techniques, physical fitness, and GK.", "is_active": True},
            {"name": "ITBP", "slug": "itbp", "category": "Paramilitary", "duration_months": 4, "fee_amount": 22000, "description": "Indo-Tibetan Border Police training with mountain terrain fitness and cold weather survival skills.", "is_active": True},
            {"name": "SSB", "slug": "ssb", "category": "Paramilitary", "duration_months": 4, "fee_amount": 22000, "description": "Sashastra Seema Bal preparation with border management and security operations training.", "is_active": True},
            {"name": "Air Force", "slug": "air-force", "category": "Air Force", "duration_months": 8, "fee_amount": 35000, "description": "Indian Air Force recruitment preparation including group discussion, physical tests, and technical knowledge.", "is_active": True},
            {"name": "Maharashtra Police", "slug": "maharashtra-police", "category": "Police", "duration_months": 3, "fee_amount": 15000, "description": "Maharashtra State Police recruitment covering physical fitness, written exam, and interview preparation.", "is_active": True},
            {"name": "MPSC", "slug": "mpsc", "category": "Government", "duration_months": 12, "fee_amount": 45000, "description": "Maharashtra Public Service Commission exam preparation with comprehensive study material and mock tests.", "is_active": True},
            {"name": "Assam Rifles", "slug": "assam-rifles", "category": "Paramilitary", "duration_months": 4, "fee_amount": 20000, "description": "Assam Rifles recruitment preparation with focus on physical endurance and written aptitude.", "is_active": True},
        ]
        for c in courses:
            c["id"] = str_id()
            c["created_at"] = now().isoformat()
            c["updated_at"] = now().isoformat()
        await db.courses.insert_many(courses)
        logger.info("Courses seeded")

    # Seed batches
    if await db.batches.count_documents({}) == 0:
        courses = await db.courses.find({}, {"_id": 0}).limit(6).to_list(6)
        timings = ["morning", "evening", "morning", "evening", "weekend", "morning"]
        for i, c in enumerate(courses):
            batch = {
                "id": str_id(), "name": f"{c['name']} - Batch {2025}-{i+1}",
                "course_id": c["id"], "start_date": "2025-01-15", "end_date": "2025-07-15",
                "timing": timings[i], "capacity": 30, "teacher_name": f"Teacher {i+1}",
                "enrolled_count": 0, "created_at": now().isoformat(), "updated_at": now().isoformat(),
            }
            await db.batches.insert_one(batch)
        logger.info("Batches seeded")

    # Seed students
    if await db.students.count_documents({}) == 0:
        courses = await db.courses.find({}, {"_id": 0}).to_list(10)
        batches = await db.batches.find({}, {"_id": 0}).to_list(10)
        names = ["Rajesh Patil", "Amit Kumar", "Suresh Deshmukh", "Priya Jadhav", "Rahul More",
                 "Sneha Kulkarni", "Vikas Pawar", "Anita Shinde", "Sanjay Gaikwad", "Pooja Chavan",
                 "Mahesh Bhosale", "Swati Sonawane", "Deepak Wagh", "Kavita Kale", "Nilesh Nikam",
                 "Manisha Salve", "Ashok Borse", "Rekha Ghule", "Sunil Dhage", "Vaishali Lokhande",
                 "Prakash Ahire", "Sapna Mahale", "Ganesh Deore", "Sunita Girase", "Tushar Badgujar",
                 "Archana Kanase", "Vinod Thorat", "Jyoti Shelar", "Arun Dhamankar", "Meena Pardeshi"]
        exams = ["Army", "Navy", "CISF", "BSF", "Police", "Air Force", "MPSC", "ITBP"]
        for i, name in enumerate(names):
            course = courses[i % len(courses)]
            batch = batches[i % len(batches)] if batches else None
            year = 2025
            code = f"{APP_STUDENT_ID_PREFIX}-{year}-{str(i+1).zfill(3)}"
            total_fees = course.get("fee_amount", 20000)
            paid = [total_fees, total_fees * 0.5, total_fees * 0.75, 0, total_fees][i % 5]
            fee_status = "paid" if paid >= total_fees else ("partial" if paid > 0 else "pending")
            student = {
                "id": str_id(), "student_code": code, "name": name,
                "mobile": f"98{str(i).zfill(8)}", "email": f"{name.split()[0].lower()}@email.com",
                "dob": f"200{i%9}-0{(i%9)+1}-{10+i%20}", "gender": "Male" if i % 3 != 1 else "Female",
                "parent_name": f"Mr. {name.split()[-1]}", "parent_mobile": f"97{str(i).zfill(8)}",
                "blood_group": ["A+", "B+", "O+", "AB+", "A-"][i%5],
                "target_exam": exams[i%len(exams)],
                "qualification": ["10th Pass", "12th Pass", "Graduate"][i%3],
                "address": f"Ward {i+1}, Jalgaon, Maharashtra",
                "course_id": course["id"], "batch_id": batch["id"] if batch else "",
                "enrollment_status": "active", "total_fees": total_fees,
                "paid_fees": paid, "fee_status": fee_status,
                "photo_url": "", "created_at": now().isoformat(), "updated_at": now().isoformat(),
            }
            await db.students.insert_one(student)
            # Add fee payment records
            if paid > 0:
                payment = {
                    "id": str_id(), "receipt_number": f"{APP_RECEIPT_PREFIX}-{str(i+1).zfill(5)}",
                    "student_id": student["id"], "student_name": name, "student_code": code,
                    "amount": paid, "payment_method": ["cash", "online", "upi"][i%3],
                    "status": "completed", "created_at": f"2025-0{(i%6)+1}-{10+i%15}T10:00:00+00:00",
                    "created_by": "system",
                }
                await db.fee_payments.insert_one(payment)
        # Update batch enrolled counts
        for batch in batches:
            count = await db.students.count_documents({"batch_id": batch["id"]})
            await db.batches.update_one({"id": batch["id"]}, {"$set": {"enrolled_count": count}})
        logger.info("Students seeded")

    # Seed alumni
    if await db.alumni.count_documents({}) == 0:
        alumni_data = [
            {"name": "Akash Patil", "exam_name": "Indian Army GD", "selection_year": "2024", "rank": "Merit", "batch_year": "2023-24"},
            {"name": "Rohan Deshmukh", "exam_name": "Navy SSR", "selection_year": "2024", "rank": "AIR 156", "batch_year": "2023-24"},
            {"name": "Priya Jadhav", "exam_name": "CISF Constable", "selection_year": "2024", "rank": "Selected", "batch_year": "2023-24"},
            {"name": "Vikram More", "exam_name": "BSF Constable", "selection_year": "2023", "rank": "Selected", "batch_year": "2022-23"},
            {"name": "Sneha Kulkarni", "exam_name": "Maharashtra Police", "selection_year": "2023", "rank": "Merit", "batch_year": "2022-23"},
            {"name": "Sanjay Gaikwad", "exam_name": "ITBP Constable", "selection_year": "2023", "rank": "Selected", "batch_year": "2022-23"},
            {"name": "Manish Pawar", "exam_name": "Air Force Group Y", "selection_year": "2024", "rank": "AIR 89", "batch_year": "2023-24"},
            {"name": "Kavita Shinde", "exam_name": "SSB Constable", "selection_year": "2022", "rank": "Selected", "batch_year": "2021-22"},
            {"name": "Deepak Chavan", "exam_name": "Army Technical", "selection_year": "2024", "rank": "Merit", "batch_year": "2023-24"},
            {"name": "Anjali Bhosale", "exam_name": "Assam Rifles", "selection_year": "2024", "rank": "Selected", "batch_year": "2023-24"},
        ]
        for a in alumni_data:
            a["id"] = str_id()
            a["photo_url"] = ""
            a["created_at"] = now().isoformat()
        await db.alumni.insert_many(alumni_data)
        logger.info("Alumni seeded")

    # Seed settings
    if await db.settings.count_documents({}) == 0:
        defaults = {
            "app_name": APP_NAME, "app_short_name": APP_SHORT_NAME,
            "logo_url": "", "primary_color": APP_PRIMARY_COLOR,
            "phone": "+91 98765 43210", "contact_email": "info@lakshyadefence.com",
            "address": "Near Bus Stand, Station Road, Jalgaon, Maharashtra 425001",
            "social_facebook": "https://facebook.com/lakshyadefence",
            "social_instagram": "https://instagram.com/lakshyadefence",
            "social_youtube": "https://youtube.com/@lakshyadefence",
            "social_whatsapp": "919876543210",
            "announcement": "",
        }
        for k, v in defaults.items():
            await db.settings.insert_one({"key": k, "value": v, "updated_at": now().isoformat()})
        logger.info("Settings seeded")

    # Seed leads
    if await db.leads.count_documents({}) == 0:
        leads = [
            {"name": "Aditya Sharma", "mobile": "9123456789", "interested_course": "Army GD", "source": "website", "status": "new"},
            {"name": "Pooja Desai", "mobile": "9234567890", "interested_course": "CISF", "source": "referral", "status": "contacted"},
            {"name": "Ravi Kumar", "mobile": "9345678901", "interested_course": "Navy SSR", "source": "walk-in", "status": "demo_scheduled"},
            {"name": "Neha Patil", "mobile": "9456789012", "interested_course": "Maharashtra Police", "source": "website", "status": "new"},
            {"name": "Kiran Wagh", "mobile": "9567890123", "interested_course": "Air Force", "source": "social_media", "status": "new"},
        ]
        for l in leads:
            l["id"] = str_id()
            l["notes"] = ""
            l["created_at"] = now().isoformat()
        await db.leads.insert_many(leads)
        logger.info("Leads seeded")

    # Write test credentials
    os.makedirs("/app/memory", exist_ok=True)
    with open("/app/memory/test_credentials.md", "w") as f:
        f.write(f"# Test Credentials\n\n## Admin\n- Email: {admin_email}\n- Password: {admin_password}\n- Role: super_admin\n\n## Student Portal\n- Login with mobile number as both username and password\n- Example: Mobile 9800000000, Password: 9800000000\n\n## Auth Endpoints\n- POST /api/auth/login (admin)\n- POST /api/student-portal/login (student)\n- GET /api/auth/me\n")

    # Seed student user accounts for portal access
    students_list = await db.students.find({}, {"_id": 0}).to_list(50)
    for s in students_list:
        existing_user = await db.users.find_one({"email": s.get("mobile")})
        if not existing_user and s.get("mobile"):
            try:
                await db.users.insert_one({
                    "id": s["id"], "email": s["mobile"], "name": s["name"],
                    "mobile": s["mobile"], "role": "student", "student_id": s["id"],
                    "password_hash": hash_password(s["mobile"]),
                    "created_at": now().isoformat(),
                })
            except Exception:
                pass
    logger.info("Student user accounts seeded")

    # Seed question bank
    if await db.questions.count_documents({}) == 0:
        subjects = ["General Knowledge", "Mathematics", "English", "Science", "Reasoning", "Current Affairs"]
        questions_data = []
        gk_questions = [
            ("Who is the Supreme Commander of the Indian Armed Forces?", "Prime Minister", "President", "Defence Minister", "Army Chief", "b"),
            ("Which is the largest paramilitary force in India?", "BSF", "CRPF", "CISF", "ITBP", "b"),
            ("The BSF was established in which year?", "1960", "1965", "1970", "1975", "b"),
            ("Which force guards the India-Pakistan border?", "ITBP", "SSB", "BSF", "Assam Rifles", "c"),
            ("National Defence Academy is located in?", "Dehradun", "Khadakwasla", "Chennai", "Hyderabad", "b"),
            ("The motto of Indian Army is?", "Jai Hind", "Service Before Self", "Duty Honour Courage", "Touch the Sky with Glory", "b"),
            ("Indian Navy Day is celebrated on?", "15 January", "1 December", "4 December", "8 October", "c"),
            ("MARCOS is a special force of?", "Indian Army", "Indian Navy", "Indian Air Force", "CRPF", "b"),
            ("Which rank is highest in Indian Army?", "Major General", "Lieutenant General", "Field Marshal", "General", "c"),
            ("CRPF full form is?", "Central Reserve Police Force", "Central Rapid Police Force", "Central Region Police Force", "Central Republic Police Force", "a"),
        ]
        math_questions = [
            ("If x + 5 = 12, then x = ?", "5", "7", "8", "6", "b"),
            ("What is 15% of 200?", "25", "30", "35", "40", "b"),
            ("Area of a circle with radius 7 cm?", "144 sq cm", "154 sq cm", "164 sq cm", "174 sq cm", "b"),
            ("HCF of 12 and 18 is?", "4", "6", "8", "3", "b"),
            ("Square root of 144?", "10", "11", "12", "14", "c"),
            ("If a train travels 240 km in 4 hours, speed is?", "50 km/h", "60 km/h", "70 km/h", "80 km/h", "b"),
            ("Simple interest on Rs 1000 at 10% for 2 years?", "100", "150", "200", "250", "c"),
            ("Ratio of 2:3 means?", "2 out of 3", "2 out of 5", "3 out of 5", "2 out of 6", "b"),
            ("Average of 10, 20, 30?", "15", "20", "25", "30", "b"),
            ("LCM of 4 and 6?", "8", "10", "12", "24", "c"),
        ]
        english_questions = [
            ("Synonym of 'Brave'?", "Coward", "Courageous", "Timid", "Weak", "b"),
            ("Antonym of 'Ancient'?", "Old", "Modern", "Historic", "Traditional", "b"),
            ("Fill: He ___ to school daily.", "go", "goes", "going", "gone", "b"),
            ("'Run' past tense?", "Runned", "Running", "Ran", "Runed", "c"),
            ("Plural of 'Child'?", "Childs", "Children", "Childrens", "Child", "b"),
            ("Meaning of 'Abundant'?", "Scarce", "Plentiful", "Little", "None", "b"),
            ("One word: 'A person who loves his country'?", "Patriot", "Traitor", "Tourist", "Diplomat", "a"),
            ("Correct spelling?", "Accomodation", "Accommodation", "Acomodation", "Acommodation", "b"),
            ("Article: ___ apple a day keeps ___ doctor away.", "A, a", "An, the", "The, an", "An, a", "b"),
            ("Voice: 'The cat caught the mouse' (passive)?", "The mouse was caught by the cat", "The mouse caught the cat", "The cat was caught", "Mouse was catching", "a"),
        ]
        for i, (text, a, b, c, d, correct) in enumerate(gk_questions):
            questions_data.append({"text": text, "option_a": a, "option_b": b, "option_c": c, "option_d": d, "correct_option": correct, "marks": 1, "negative_marks": 0.25, "difficulty": ["easy", "medium", "hard"][i % 3], "subject": "General Knowledge", "topic": "Defence"})
        for i, (text, a, b, c, d, correct) in enumerate(math_questions):
            questions_data.append({"text": text, "option_a": a, "option_b": b, "option_c": c, "option_d": d, "correct_option": correct, "marks": 1, "negative_marks": 0.25, "difficulty": ["easy", "medium", "hard"][i % 3], "subject": "Mathematics", "topic": "Arithmetic"})
        for i, (text, a, b, c, d, correct) in enumerate(english_questions):
            questions_data.append({"text": text, "option_a": a, "option_b": b, "option_c": c, "option_d": d, "correct_option": correct, "marks": 1, "negative_marks": 0.25, "difficulty": ["easy", "medium", "hard"][i % 3], "subject": "English", "topic": "Grammar"})
        for q in questions_data:
            q["id"] = str_id()
            q["created_at"] = now().isoformat()
        await db.questions.insert_many(questions_data)
        logger.info(f"Question bank seeded: {len(questions_data)} questions")

        # Seed exams
        all_q = await db.questions.find({}, {"_id": 0, "id": 1, "subject": 1}).to_list(100)
        gk_qids = [q["id"] for q in all_q if q.get("subject") == "General Knowledge"][:10]
        math_qids = [q["id"] for q in all_q if q.get("subject") == "Mathematics"][:10]
        eng_qids = [q["id"] for q in all_q if q.get("subject") == "English"][:10]
        exams_data = [
            {"title": "GK Weekly Test - Week 1", "exam_type": "weekly_test", "duration_minutes": 30, "total_marks": 10, "passing_marks": 4, "question_ids": gk_qids, "is_active": True, "status": "scheduled", "scheduled_date": "2025-04-10"},
            {"title": "Mathematics Mock Test", "exam_type": "mock_exam", "duration_minutes": 45, "total_marks": 10, "passing_marks": 4, "question_ids": math_qids, "is_active": True, "status": "scheduled", "scheduled_date": "2025-04-12"},
            {"title": "English Proficiency Test", "exam_type": "unit_test", "duration_minutes": 30, "total_marks": 10, "passing_marks": 4, "question_ids": eng_qids, "is_active": True, "status": "scheduled", "scheduled_date": "2025-04-15"},
        ]
        for e in exams_data:
            e["id"] = str_id()
            e["created_at"] = now().isoformat()
        await db.exams.insert_many(exams_data)
        logger.info("Exams seeded")

        # Seed DPS session
        today = now().strftime("%Y-%m-%d")
        mixed_qids = (gk_qids[:4] + math_qids[:3] + eng_qids[:3])
        dps_doc = {
            "id": str_id(), "title": f"Daily Practice - {today}", "subject": "Mixed",
            "batch_id": "", "question_ids": mixed_qids, "date": today,
            "submissions_count": 0, "created_at": now().isoformat(),
        }
        await db.dps_sessions.insert_one(dps_doc)
        logger.info("DPS session seeded")

    # Create indexes
    await db.users.create_index("email", unique=True)
    await db.users.create_index("id", unique=True)
    await db.students.create_index("id", unique=True)
    await db.students.create_index("student_code", unique=True)
    await db.students.create_index([("name", 1)])
    await db.courses.create_index("id", unique=True)
    await db.courses.create_index("slug", unique=True)
    await db.batches.create_index("id", unique=True)
    await db.fee_payments.create_index("id", unique=True)
    await db.attendance.create_index([("batch_id", 1), ("date", 1), ("student_id", 1)])
    await db.alumni.create_index("id", unique=True)
    await db.leads.create_index("id", unique=True)
    await db.settings.create_index("key", unique=True)
    await db.questions.create_index("id", unique=True)
    await db.questions.create_index([("subject", 1), ("difficulty", 1)])
    await db.exams.create_index("id", unique=True)
    await db.exam_submissions.create_index([("exam_id", 1), ("student_id", 1)])
    await db.dps_sessions.create_index("id", unique=True)
    await db.dps_sessions.create_index("date", unique=True)
    await db.dps_submissions.create_index([("dps_id", 1), ("student_id", 1)])
    await db.dps_streaks.create_index("student_id", unique=True)
    logger.info("Database indexes created")

# ─── STARTUP / SHUTDOWN ───────────────────────────────────────
@app.on_event("startup")
async def startup():
    await seed_data()
    logger.info(f"{APP_NAME} backend started")

@app.on_event("shutdown")
async def shutdown():
    client.close()

app.include_router(api)
