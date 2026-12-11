from pydantic import BaseModel, Field, model_validator
from typing import List, Optional, Dict, Any


class ShapDriver(BaseModel):
    feature: str
    label: str
    impact: float


class VisitPayload(BaseModel):
    visit_uuid: str
    abha_id: str
    patient_name: str
    age: int = Field(..., ge=1, le=120)
    gender: str
    mobile: str
    village: str = "Holebenavalli"
    visit_date: str
    systolic_bp: int = Field(..., ge=40, le=300)
    diastolic_bp: int = Field(..., ge=20, le=200)
    random_glucose: int = Field(..., ge=20, le=1000)
    spo2: int = Field(..., ge=40, le=100)
    symptom_severity_score: int = Field(0, ge=0, le=3)
    symptoms_text: str = ""
    missed_doses_7d: int = Field(0, ge=0, le=7)
    days_overdue_refill: int = Field(0, ge=0, le=365)
    risk_score: float = Field(..., ge=0.0, le=1.0)
    risk_level: str  # "HIGH", "MODERATE", "ROUTINE"
    shap_drivers: List[ShapDriver] = []
    prescription_text: str = ""
    doctor_signed_off: bool = False
    version: int = 1
    updated_at: str

    @model_validator(mode="after")
    def check_bp_order(self):
        if self.diastolic_bp >= self.systolic_bp:
            raise ValueError("diastolic_bp must be strictly lower than systolic_bp")
        return self


class SyncBatchRequest(BaseModel):
    device_id: str = "camp-android-01"
    visits: List[VisitPayload]


class AshaCheckInRequest(BaseModel):
    followup_bp_sys: int = Field(..., ge=40, le=300)
    followup_bp_dia: int = Field(..., ge=20, le=200)
    followup_glucose: Optional[int] = Field(None, ge=20, le=1000)
    symptom_status: str  # "Improved", "No Change", "Worsened"
    adherence_ok: bool
    asha_notes: str = ""

    @model_validator(mode="after")
    def check_followup_bp_order(self):
        if self.followup_bp_dia >= self.followup_bp_sys:
            raise ValueError("followup_bp_dia must be strictly lower than followup_bp_sys")
        return self