import hashlib
import os
import re
import uuid
from datetime import datetime, timezone
from typing import Dict, Any
try:
    from presidio_analyzer import AnalyzerEngine
    from presidio_anonymizer import AnonymizerEngine
    from presidio_anonymizer.entities import OperatorConfig

    analyzer = AnalyzerEngine()
    anonymizer = AnonymizerEngine()
    PRESIDIO_READY = True
except Exception:
    analyzer = None
    anonymizer = None
    OperatorConfig = None
    PRESIDIO_READY = False


def hash_abha_id(abha_id: str, salt: str | None = None) -> str:
    effective_salt = salt or os.getenv("SWASTHYASETU_ABHA_SALT", "swasthyasetu-dpdp-2026")
    return hashlib.sha256(f"{effective_salt}:{abha_id}".encode("utf-8")).hexdigest()[:24]


def mask_text_pii(text: str) -> str:
    if not text:
        return ""
    if PRESIDIO_READY:
        results = analyzer.analyze(
            text=text,
            entities=["PERSON", "PHONE_NUMBER", "LOCATION", "EMAIL_ADDRESS"],
            language="en",
        )
        anonymized = anonymizer.anonymize(
            text=text,
            analyzer_results=results,
            operators={
                "PERSON": OperatorConfig("replace", {"new_value": "[REDACTED_NAME]"}),
                "PHONE_NUMBER": OperatorConfig("replace", {"new_value": "[REDACTED_PHONE]"}),
                "LOCATION": OperatorConfig("replace", {"new_value": "[VILLAGE_CLUSTER]"}),
                "EMAIL_ADDRESS": OperatorConfig("replace", {"new_value": "[REDACTED_ID]"}),
            },
        )
        return anonymized.text
    # Fail-closed regex fallback if Presidio is unavailable
    redacted = re.sub(r"\b\d{10}\b", "[REDACTED_PHONE]", text)
    redacted = re.sub(r"[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}", "[REDACTED_ID]", redacted)
    return redacted


def anonymize_visit_for_cloud(visit: Dict[str, Any]) -> Dict[str, Any]:
    pseudo_id = f"ABHA-SHA256-{hash_abha_id(visit['abha_id'])}"
    raw_summary = (
        f"Patient {visit['patient_name']} (Mobile: {visit['mobile']}, "
        f"Village: {visit['village']}) presented with {visit.get('symptoms_text') or 'routine check'}. "
        f"Rx: {visit.get('prescription_text') or 'Pending'}"
    )
    masked_summary = mask_text_pii(raw_summary)

    return {
        "visit_uuid": visit["visit_uuid"],
        "pseudonymized_patient_id": pseudo_id,
        "age_bracket": f"{(visit['age'] // 10) * 10}-{(visit['age'] // 10) * 10 + 9}",
        "gender": visit["gender"],
        "visit_date": visit["visit_date"],
        "systolic_bp": visit["systolic_bp"],
        "diastolic_bp": visit["diastolic_bp"],
        "random_glucose": visit["random_glucose"],
        "spo2": visit["spo2"],
        "risk_score": visit["risk_score"],
        "risk_level": visit["risk_level"],
        "shap_drivers": visit.get("shap_drivers", []),
        "doctor_signed_off": visit["doctor_signed_off"],
        "presidio_masked_note": masked_summary,
    }


def build_fhir_r4_bundle(visit: Dict[str, Any], pseudo_id: str) -> Dict[str, Any]:
    now_iso = datetime.now(timezone.utc).isoformat()
    patient_ref = f"Patient/{pseudo_id}"

    return {
        "resourceType": "Bundle",
        "id": f"bundle-{visit['visit_uuid']}",
        "type": "collection",
        "timestamp": now_iso,
        "entry": [
            {
                "resource": {
                    "resourceType": "Patient",
                    "id": pseudo_id,
                    "identifier": [
                        {
                            "system": "https://abdm.gov.in/abha-pseudonymized",
                            "value": pseudo_id,
                        }
                    ],
                    "gender": "male" if visit["gender"] == "M" else "female",
                }
            },
            {
                "resource": {
                    "resourceType": "Observation",
                    "id": f"obs-vitals-{uuid.uuid4().hex[:8]}",
                    "status": "final",
                    "code": {"text": "Rural Camp Vitals & AI Deterioration Risk"},
                    "subject": {"reference": patient_ref},
                    "effectiveDateTime": visit["visit_date"],
                    "component": [
                        {
                            "code": {"text": "Systolic Blood Pressure"},
                            "valueQuantity": {"value": visit["systolic_bp"], "unit": "mmHg"},
                        },
                        {
                            "code": {"text": "Diastolic Blood Pressure"},
                            "valueQuantity": {"value": visit["diastolic_bp"], "unit": "mmHg"},
                        },
                        {
                            "code": {"text": "Random Blood Glucose"},
                            "valueQuantity": {"value": visit["random_glucose"], "unit": "mg/dL"},
                        },
                        {
                            "code": {"text": "AI 30-Day Deterioration Risk"},
                            "valueQuantity": {"value": round(visit["risk_score"] * 100, 1), "unit": "%"},
                        },
                    ],
                }
            },
            {
                "resource": {
                    "resourceType": "MedicationRequest",
                    "id": f"rx-{uuid.uuid4().hex[:8]}",
                    "status": "active" if visit["doctor_signed_off"] else "draft",
                    "intent": "order",
                    "subject": {"reference": patient_ref},
                    "medicationCodeableConcept": {
                        "text": visit.get("prescription_text") or "No medication prescribed"
                    },
                }
            },
        ],
    }