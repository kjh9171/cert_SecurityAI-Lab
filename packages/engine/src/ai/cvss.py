"""CVSS v3.1 Score Calculator"""

def calculate_cvss_score(vuln_data: dict) -> dict:
    """Calculate CVSS v3.1 base score"""
    # Simplified CVSS calculation
    # In production, use the official FIRST CVSS library

    attack_vector = vuln_data.get("attack_vector", "network")
    attack_complexity = vuln_data.get("attack_complexity", "low")
    privileges_required = vuln_data.get("privileges_required", "none")
    user_interaction = vuln_data.get("user_interaction", "none")
    scope = vuln_data.get("scope", "unchanged")
    confidentiality = vuln_data.get("confidentiality", "high")
    integrity = vuln_data.get("integrity", "high")
    availability = vuln_data.get("availability", "high")

    # Base metrics scoring (simplified)
    exploitability = 8.0 if attack_vector == "network" else 6.0
    impact = 9.0 if confidentiality == "high" else 5.0

    base_score = min(10.0, (exploitability * 0.4 + impact * 0.6))

    severity = "critical" if base_score >= 9.0 else \
               "high" if base_score >= 7.0 else \
               "medium" if base_score >= 4.0 else "low"

    return {
        "base_score": round(base_score, 1),
        "severity": severity,
        "vector": f"AV:{attack_vector[0].upper()}/AC:{attack_complexity[0].upper()}/PR:{privileges_required[0].upper()}/UI:{user_interaction[0].upper()}/S:{scope[0].upper()}/C:{confidentiality[0].upper()}/I:{integrity[0].upper()}/A:{availability[0].upper()}"
    }
