from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any


class ShapDriver(BaseModel):
    feature: str
    label: str
    impact: float


class VisitPayload(BaseModel):
    visit_uuid: str
    abha_id: str
    patient_name: str
    age: int
    gender: str
    mobile: str
    village: str = "Holebenavalli"
    visit_date: str
    systolic_bp: int
    diastolic_bp: int
    random_glucose: int
    spo2: int
    symptom_severity_score: int = 0
    symptoms_text: str = ""
    missed_doses_7d: int = 0
    days_overdue_refill: int = 0
    risk_score: float
    risk_level: str  # "HIGH", "MODERATE", "ROUTINE"
    shap_drivers: List[ShapDriver] = []
    prescription_text: str = ""
    doctor_signed_off: bool = False
    version: int = 1
    updated_at: str


class SyncBatchRequest(BaseModel):
    device_id: str = "camp-android-01"
    visits: List[VisitPayload]


class AshaCheckInRequest(BaseModel):
    followup_bp_sys: int
    followup_bp_dia: int
    followup_glucose: Optional[int] = None
    symptom_status: str  # "Improved", "No Change", "Worsened"
    adherence_ok: bool
    asha_notes: str = ""