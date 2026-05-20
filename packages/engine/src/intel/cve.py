"""NVD CVE API integration"""
import httpx

NVD_API_URL = "https://services.nvd.nist.gov/rest/json/cve/2.0"

async def fetch_cve(cve_id: str) -> dict:
    """Fetch CVE details from NVD API"""
    async with httpx.AsyncClient(timeout=10.0) as client:
        response = await client.get(f"{NVD_API_URL}", params={"cveId": cve_id})
        if response.status_code == 200:
            data = response.json()
            if data.get("vulnerabilities"):
                vuln = data["vulnerabilities"][0]["cve"]
                return {
                    "cve_id": cve_id,
                    "description": vuln.get("descriptions", [{}])[0].get("value", ""),
                    "metrics": vuln.get("metrics", {}),
                    "references": vuln.get("references", []),
                    "published": vuln.get("published"),
                    "last_modified": vuln.get("lastModified"),
                }
        return {"error": "CVE not found", "cve_id": cve_id}
