from ocr_bhashini import router as ocr_bhashini_router
import os
import json
import sqlite3
import uuid
from datetime import datetime, timezone
from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from schemas import SyncBatchRequest, AshaCheckInRequest
from privacy_fhir import anonymize_visit_for_cloud, build_fhir_r4_bundle

for _env_path in (os.path.join(os.path.dirname(__file__), "..", ".env"), os.path.join(os.path.dirname(__file__), ".env")):
    if os.path.exists(_env_path):
        with open(_env_path, encoding="utf-8") as _ef:
            for _line in _ef:
                _line = _line.strip()
                if _line and not _line.startswith("#") and "=" in _line:
                    _k, _v = _line.split("=", 1)
                    os.environ.setdefault(_k.strip(), _v.strip().strip('"').strip("'"))

DATABASE_URL = os.getenv("DATABASE_URL")
USE_POSTGRES = bool(DATABASE_URL and DATABASE_URL.startswith("postgres"))
if USE_POSTGRES:
    import psycopg2
    from psycopg2.extras import RealDictCursor

app = FastAPI(title="SwasthyaSetu AI Cloud Sync & ASHA API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

DB_PATH = "cloud_swasthyasetu.db"


def get_db():
    if USE_POSTGRES:
        try:
            return psycopg2.connect(DATABASE_URL, cursor_factory=RealDictCursor)
        except psycopg2.OperationalError:
            fallback_hostaddr = os.getenv("DB_HOSTADDR", "18.136.225.198")
            return psycopg2.connect(
                DATABASE_URL,
                hostaddr=fallback_hostaddr,
                cursor_factory=RealDictCursor,
            )
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA journal_mode=WAL")
    return conn


def _q(sql: str) -> str:
    return sql.replace("?", "%s") if USE_POSTGRES else sql


def _parse_iso_utc(ts: str) -> datetime:
    try:
        dt = datetime.fromisoformat(ts.replace("Z", "+00:00"))
        return dt if dt.tzinfo else dt.replace(tzinfo=timezone.utc)
    except Exception:
        return datetime.min.replace(tzinfo=timezone.utc)


def init_db():
    conn = get_db()
    cur = conn.cursor()
    ddl = """
        CREATE TABLE IF NOT EXISTS synced_visits (
            visit_uuid TEXT PRIMARY KEY,
            abha_id TEXT,
            version INTEGER,
            updated_at TEXT,
            raw_json TEXT,
            masked_json TEXT,
            fhir_bundle_json TEXT
        );

        CREATE TABLE IF NOT EXISTS asha_tasks (
            task_id TEXT PRIMARY KEY,
            visit_uuid TEXT UNIQUE,
            abha_id TEXT,
            patient_name TEXT,
            age INTEGER,
            village TEXT,
            mobile TEXT,
            camp_bp TEXT,
            camp_glucose INTEGER,
            risk_score REAL,
            prescription_text TEXT,
            top_driver TEXT,
            status TEXT,
            followup_bp TEXT,
            followup_glucose INTEGER,
            symptom_status TEXT,
            adherence_ok INTEGER,
            asha_notes TEXT,
            updated_at TEXT
        );
    """
    if USE_POSTGRES:
        cur.execute(ddl)
    else:
        cur.executescript(ddl)
    conn.commit()
    conn.close()


init_db()


@app.get("/api/health")
def health_check():
    return {"status": "online", "service": "SwasthyaSetu AI Cloud"}


def _dispatch_asha_tasks_bg(tasks_to_create: list[dict]):
    if not tasks_to_create:
        return
    conn = get_db()
    try:
        cur = conn.cursor()
        for t in tasks_to_create:
            cur.execute(
                _q("""
                INSERT INTO asha_tasks (
                    task_id, visit_uuid, abha_id, patient_name, age, village, mobile,
                    camp_bp, camp_glucose, risk_score, prescription_text, top_driver,
                    status, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(visit_uuid) DO NOTHING
                """),
                (
                    f"task-{uuid.uuid4().hex[:8]}",
                    t["visit_uuid"],
                    t["abha_id"],
                    t["patient_name"],
                    t["age"],
                    t["village"],
                    t["mobile"],
                    t["camp_bp"],
                    t["camp_glucose"],
                    t["risk_score"],
                    t["prescription_text"],
                    t["top_driver"],
                    "Follow-Up Due",
                    t["updated_at"],
                ),
            )
        conn.commit()
    finally:
        conn.close()


@app.post("/api/sync")
def crdt_delta_sync(batch: SyncBatchRequest, background_tasks: BackgroundTasks):
    conn = get_db()
    cur = conn.cursor()
    merged_count = 0
    skipped_count = 0
    tasks_to_create = []

    for visit in batch.visits:
        v_dict = visit.model_dump()
        cur.execute(
            _q("SELECT version, updated_at FROM synced_visits WHERE visit_uuid = ?"),
            (visit.visit_uuid,),
        )
        existing = cur.fetchone()

        # CRDT Last-Writer-Wins merge check
        if existing and (
            existing["version"] > visit.version
            or (
                existing["version"] == visit.version
                and _parse_iso_utc(existing["updated_at"]) >= _parse_iso_utc(visit.updated_at)
            )
        ):
            skipped_count += 1
            continue

        masked = anonymize_visit_for_cloud(v_dict)
        fhir_bundle = build_fhir_r4_bundle(v_dict, masked["pseudonymized_patient_id"])

        cur.execute(
            _q("""
            INSERT INTO synced_visits (visit_uuid, abha_id, version, updated_at, raw_json, masked_json, fhir_bundle_json)
            VALUES (?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(visit_uuid) DO UPDATE SET
                version = excluded.version,
                updated_at = excluded.updated_at,
                raw_json = excluded.raw_json,
                masked_json = excluded.masked_json,
                fhir_bundle_json = excluded.fhir_bundle_json
            """),
            (
                visit.visit_uuid,
                visit.abha_id,
                visit.version,
                visit.updated_at,
                json.dumps(v_dict),
                json.dumps(masked),
                json.dumps(fhir_bundle),
            ),
        )
        merged_count += 1

        # Queue ASHA follow-up task for High/Moderate risk signed visits (non-blocking)
        if visit.doctor_signed_off and (visit.risk_score >= 0.55 or visit.risk_level in ("HIGH", "MODERATE")):
            top_driver = (
                visit.shap_drivers[0].label
                if visit.shap_drivers
                else "Elevated chronic deterioration risk"
            )
            tasks_to_create.append({
                "visit_uuid": visit.visit_uuid,
                "abha_id": visit.abha_id,
                "patient_name": visit.patient_name,
                "age": visit.age,
                "village": visit.village,
                "mobile": visit.mobile,
                "camp_bp": f"{visit.systolic_bp}/{visit.diastolic_bp}",
                "camp_glucose": visit.random_glucose,
                "risk_score": visit.risk_score,
                "prescription_text": visit.prescription_text or "Review prescribed regimen",
                "top_driver": top_driver,
                "updated_at": visit.updated_at,
            })

    conn.commit()
    conn.close()
    if tasks_to_create:
        background_tasks.add_task(_dispatch_asha_tasks_bg, tasks_to_create)

    return {
        "status": "synced",
        "merged": merged_count,
        "skipped_older_crdt": skipped_count,
        "new_asha_tasks": len(tasks_to_create),
    }


@app.get("/api/privacy-inspector")
def get_privacy_inspector():
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        "SELECT visit_uuid, version, updated_at, raw_json, masked_json, fhir_bundle_json FROM synced_visits ORDER BY updated_at DESC"
    )
    rows = cur.fetchall()
    conn.close()
    return [
        {
            "visit_uuid": r["visit_uuid"],
            "version": r["version"],
            "updated_at": r["updated_at"],
            "raw_payload": json.loads(r["raw_json"]),
            "presidio_masked": json.loads(r["masked_json"]),
            "hl7_fhir_bundle": json.loads(r["fhir_bundle_json"]),
        }
        for r in rows
    ]


@app.get("/api/asha/tasks")
def list_asha_tasks():
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        "SELECT * FROM asha_tasks ORDER BY risk_score DESC, updated_at DESC"
    )
    rows = cur.fetchall()
    conn.close()
    return [dict(r) for r in rows]


@app.delete("/api/asha/tasks/{task_id}")
def delete_asha_task(task_id: str):
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        _q("DELETE FROM asha_tasks WHERE task_id = ? OR visit_uuid = ?"),
        (task_id, task_id),
    )
    removed = cur.rowcount
    conn.commit()
    conn.close()
    return {"deleted": True, "task_id": task_id, "removed_count": removed}


@app.post("/api/asha/tasks/{task_id}/checkin")
def submit_asha_checkin(task_id: str, checkin: AshaCheckInRequest):
    conn = get_db()
    cur = conn.cursor()
    cur.execute(
        _q("SELECT * FROM asha_tasks WHERE task_id = ?"), (task_id,)
    )
    task = cur.fetchone()
    if not task:
        conn.close()
        raise HTTPException(status_code=404, detail="ASHA task not found")

    # Automated clinical recovery decision rule for ASHA worker
    if (
        checkin.symptom_status == "Worsened"
        or checkin.followup_bp_sys >= 160
        or checkin.followup_bp_dia >= 100
        or (checkin.followup_glucose is not None and checkin.followup_glucose >= 250)
    ):
        new_status = "Urgent PHC Referral"
    elif checkin.symptom_status == "Improved" and checkin.adherence_ok:
        new_status = "Stabilizing"
    else:
        new_status = "Needs Doctor Review"

    now_iso = datetime.now(timezone.utc).isoformat()
    cur.execute(
        """
        UPDATE asha_tasks
        SET status = ?,
            followup_bp = ?,
            followup_glucose = ?,
            symptom_status = ?,
            adherence_ok = ?,
            asha_notes = ?,
            updated_at = ?
        WHERE task_id = ?
        """,
        (
            new_status,
            f"{checkin.followup_bp_sys}/{checkin.followup_bp_dia}",
            checkin.followup_glucose,
            checkin.symptom_status,
            1 if checkin.adherence_ok else 0,
            checkin.asha_notes,
            now_iso,
            task_id,
        ),
    )
    conn.commit()
    conn.close()
    return {
        "task_id": task_id,
        "patient_name": task["patient_name"],
        "updated_status": new_status,
        "updated_at": now_iso,
    }
@app.get("/api/analytics/village-clusters")
def get_village_clusters():
    conn = get_db()
    cur = conn.cursor()
    cur.execute("SELECT raw_json FROM synced_visits")
    rows = cur.fetchall()
    conn.close()

    clusters = {}
    for r in rows:
        d = json.loads(r["raw_json"])
        village = d.get("village") or "Unknown"
        if village not in clusters:
            clusters[village] = {
                "village": village,
                "total_visits": 0,
                "high_risk_count": 0,
                "moderate_risk_count": 0,
                "risk_sum": 0.0,
            }
        c = clusters[village]
        c["total_visits"] += 1
        c["risk_sum"] += float(d.get("risk_score") or 0.0)
        lvl = d.get("risk_level")
        if lvl == "HIGH":
            c["high_risk_count"] += 1
        elif lvl == "MODERATE":
            c["moderate_risk_count"] += 1

    result = []
    for c in clusters.values():
        elevated = c["high_risk_count"] + c["moderate_risk_count"]
        result.append({
            "village": c["village"],
            "total_visits": c["total_visits"],
            "high_risk_count": c["high_risk_count"],
            "moderate_risk_count": c["moderate_risk_count"],
            "avg_risk_score": round(c["risk_sum"] / c["total_visits"], 3) if c["total_visits"] else 0.0,
            "cluster_alert": elevated >= 2,
        })
    result.sort(key=lambda x: (x["high_risk_count"], x["avg_risk_score"]), reverse=True)
    return result


app.include_router(ocr_bhashini_router)
