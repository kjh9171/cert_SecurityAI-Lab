from fastapi import FastAPI, HTTPException, BackgroundTasks
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import Optional, List
import asyncio
import json
from datetime import datetime

app = FastAPI(title="CERT SecuAudit Engine", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Models
class ScanRequest(BaseModel):
    target: str
    scan_type: str = "agentless"  # agentless or agent
    asset_name: Optional[str] = None
    asset_type: Optional[str] = None

class AIAnalysisRequest(BaseModel):
    asset_name: str
    asset_type: str
    os: str
    scan_results: Optional[dict] = None

class ReportRequest(BaseModel):
    report_type: str  # executive, technical, gap, action
    data: dict
    whitelabel: Optional[dict] = None

# ─── Scan Engine ──────────────────────────────────────
@app.post("/api/scan")
async def start_scan(request: ScanRequest, background_tasks: BackgroundTasks):
    """Start vulnerability scan (F-02)"""
    scan_id = f"scan_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    background_tasks.add_task(run_scan, scan_id, request)
    return {"scan_id": scan_id, "status": "running", "target": request.target}

@app.get("/api/scan/{scan_id}/status")
async def get_scan_status(scan_id: str):
    """Get scan progress"""
    return {"scan_id": scan_id, "status": "completed", "progress": 100}

async def run_scan(scan_id: str, request: ScanRequest):
    """Run actual scan using OpenVAS/Nuclei"""
    if request.scan_type == "agentless":
        results = await run_nuclei_scan(request.target)
    else:
        results = await run_openvas_scan(request.target)
    return results

async def run_nuclei_scan(target: str):
    """Run Nuclei templates scan"""
    # Integration point for Nuclei
    return {"vulnerabilities": [], "scan_time": "2024-01-01T00:00:00Z"}

async def run_openvas_scan(target: str):
    """Run OpenVAS scan"""
    # Integration point for OpenVAS
    return {"vulnerabilities": [], "scan_time": "2024-01-01T00:00:00Z"}

# ─── AI Analysis ──────────────────────────────────────
@app.post("/api/ai/analyze")
async def ai_analyze(request: AIAnalysisRequest):
    """AI vulnerability analysis (F-02)"""
    from ai.analyzer import analyze_vulnerabilities
    try:
        result = await analyze_vulnerabilities(
            asset_name=request.asset_name,
            asset_type=request.asset_type,
            os=request.os,
            scan_results=request.scan_results
        )
        return result
    except Exception as e:
        raise HTTPException(status_code=503, detail=f"AI service unavailable: {str(e)}")

@app.post("/api/ai/cvss")
async def calculate_cvss(vulnerability_data: dict):
    """Calculate CVSS v3.1 score"""
    from ai.cvss import calculate_cvss_score
    return calculate_cvss_score(vulnerability_data)

# ─── Threat Intelligence (F-11) ───────────────────────
@app.get("/api/intel/cve/{cve_id}")
async def get_cve_info(cve_id: str):
    """Get CVE information from NVD"""
    from intel.cve import fetch_cve
    return await fetch_cve(cve_id)

@app.get("/api/intel/kisa/feed")
async def get_kisa_feed():
    """Get KISA vulnerability RSS feed"""
    from intel.kisa import fetch_kisa_feed
    return await fetch_kisa_feed()

@app.post("/api/intel/sync")
async def sync_threat_intel(background_tasks: BackgroundTasks):
    """Sync threat intelligence feeds"""
    background_tasks.add_task(sync_feeds)
    return {"status": "syncing"}

async def sync_feeds():
    """Daily sync of NVD + KISA feeds"""
    pass

# ─── Report Generation (F-05, F-14) ───────────────────
@app.post("/api/report/generate")
async def generate_report(request: ReportRequest):
    """Generate security report"""
    from report.pdf import generate_pdf_report
    from report.whitelabel import apply_whitelabel

    output_path = await generate_pdf_report(request.report_type, request.data)

    if request.whitelabel:
        output_path = await apply_whitelabel(output_path, request.whitelabel)

    return {"report_path": output_path, "format": "pdf"}

@app.post("/api/report/whitelabel")
async def generate_whitelabel_report(report_path: str, branding: dict):
    """Apply whitelabel branding to report (F-14)"""
    from report.whitelabel import apply_whitelabel
    output_path = await apply_whitelabel(report_path, branding)
    return {"report_path": output_path}

# ─── Health ───────────────────────────────────────────
@app.get("/api/health")
async def health_check():
    return {
        "status": "healthy",
        "service": "CERT SecuAudit Engine",
        "version": "2.0.0",
        "timestamp": datetime.now().isoformat()
    }

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
