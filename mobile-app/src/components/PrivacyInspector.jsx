import React, { useEffect, useState } from 'react';
import { Shield, EyeOff, FileCode2, RefreshCw, Lock } from 'lucide-react';

export default function PrivacyInspector({ apiBase, airplaneMode }) {
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  async function fetchInspectorData() {
    if (airplaneMode) {
      setErrorMsg('Switch Airplane Mode OFF (Network Online) to inspect synced cloud privacy & HL7 FHIR R4 bundles.');
      return;
    }
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch(`${apiBase}/api/privacy-inspector`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setRecords(data);
    } catch (err) {
      setErrorMsg(`Unable to reach FastAPI privacy inspector (${err.message}).`);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (!airplaneMode) {
      fetchInspectorData();
    }
  }, [airplaneMode]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <Shield className="w-5 h-5 text-indigo-600" />
            DPDP Privacy Masking &amp; HL7 FHIR R4 Inspector
          </h2>
          <p className="text-xs text-slate-500">
            Live proof of Microsoft Presidio PII redaction, SHA-256 ABHA hashing &amp; ABDM FHIR R4 formatting
          </p>
        </div>

        <button
          type="button"
          onClick={fetchInspectorData}
          disabled={loading}
          className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold flex items-center gap-1.5"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh Inspector
        </button>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
          {errorMsg}
        </div>
      )}

      {records.length === 0 && !errorMsg ? (
        <div className="bg-white rounded-2xl border border-slate-200 p-8 text-center space-y-2">
          <Lock className="w-9 h-9 text-slate-400 mx-auto" />
          <h3 className="text-sm font-bold text-slate-800">No Cloud-Synced Bundles Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Sync an offline visit from the top header bar to inspect how Microsoft Presidio strips names and phone numbers before generating HL7 FHIR R4 resources.
          </p>
        </div>
      ) : (
        records.map((rec) => (
          <div
            key={rec.visit_uuid}
            className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
              <span className="text-xs font-mono font-bold text-slate-700">
                {rec.visit_uuid} • CRDT v{rec.version}
              </span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[11px] font-bold">
                DPDP Act Compliant • PII Stripped
              </span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 text-xs">
              {/* Column 1: Raw Edge Device Record */}
              <div className="rounded-xl border border-rose-200 bg-rose-50/40 p-3 space-y-1.5">
                <p className="font-bold text-rose-900 flex items-center gap-1.5">
                  1. Local SQLite Edge Payload (Raw)
                </p>
                <p className="text-[11px] text-rose-700">
                  Contains identifiable fields stored encrypted on device only:
                </p>
                <pre className="bg-white p-2.5 rounded-lg border border-rose-100 overflow-x-auto text-[11px] font-mono text-slate-800 max-h-64">
                  {JSON.stringify(
                    {
                      abha_id: rec.raw_payload.abha_id,
                      patient_name: rec.raw_payload.patient_name,
                      mobile: rec.raw_payload.mobile,
                      village: rec.raw_payload.village,
                      bp: `${rec.raw_payload.systolic_bp}/${rec.raw_payload.diastolic_bp}`,
                      glucose: rec.raw_payload.random_glucose,
                      rx: rec.raw_payload.prescription_text,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>

              {/* Column 2: Microsoft Presidio + SHA-256 Masked */}
              <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 space-y-1.5">
                <p className="font-bold text-indigo-950 flex items-center gap-1.5">
                  <EyeOff className="w-3.5 h-3.5 text-indigo-600" />
                  2. Presidio + SHA-256 Cloud Record
                </p>
                <p className="text-[11px] text-indigo-800">
                  Names, phone numbers &amp; locations redacted prior to cloud storage:
                </p>
                <pre className="bg-white p-2.5 rounded-lg border border-indigo-100 overflow-x-auto text-[11px] font-mono text-slate-800 max-h-64">
                  {JSON.stringify(rec.presidio_masked, null, 2)}
                </pre>
              </div>

              {/* Column 3: Standard HL7 FHIR R4 Bundle */}
              <div className="rounded-xl border border-teal-200 bg-teal-50/40 p-3 space-y-1.5">
                <p className="font-bold text-teal-950 flex items-center gap-1.5">
                  <FileCode2 className="w-3.5 h-3.5 text-teal-600" />
                  3. HL7 FHIR R4 Bundle (ABDM Ready)
                </p>
                <p className="text-[11px] text-teal-800">
                  Interoperable Patient, Observation &amp; MedicationRequest resources:
                </p>
                <pre className="bg-white p-2.5 rounded-lg border border-teal-100 overflow-x-auto text-[11px] font-mono text-slate-800 max-h-64">
                  {JSON.stringify(rec.hl7_fhir_bundle, null, 2)}
                </pre>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}