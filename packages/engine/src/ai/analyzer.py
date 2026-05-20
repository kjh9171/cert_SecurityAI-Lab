"""AI vulnerability analyzer using GPT/Gemini"""
import os
import json
import httpx

OPENROUTER_API_KEY = os.getenv("OPENROUTER_API_KEY")
GEMINI_API_KEY = os.getenv("GOOGLE_GENERATIVE_AI_API_KEY")

async def analyze_vulnerabilities(asset_name: str, asset_type: str, os: str, scan_results: dict = None):
    """Generate AI vulnerability analysis"""
    prompt = f"""You are a security audit AI. Analyze the following server for vulnerabilities based on KISA security guide.

Server: {asset_name}
Type: {asset_type}
OS: {os}

Generate a realistic vulnerability assessment result in JSON format ONLY:
{{
  "score": <0-100>,
  "critical_count": <number>,
  "high_count": <number>,
  "medium_count": <number>,
  "low_count": <number>,
  "vulnerabilities": [
    {{
      "title": "<vulnerability title>",
      "description": "<description>",
      "severity": "critical|high|medium|low",
      "category": "<category>",
      "remediation": "<remediation steps>",
      "isms_control_id": "<ISMS-P control ID if applicable>"
    }}
  ]
}}

Generate 5-10 vulnerabilities covering different severity levels."""

    # Try OpenRouter first
    if OPENROUTER_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    "https://openrouter.ai/api/v1/chat/completions",
                    headers={
                        "Authorization": f"Bearer {OPENROUTER_API_KEY}",
                        "Content-Type": "application/json",
                        "HTTP-Referer": "https://secuaudit.certsecurity.co.kr",
                    },
                    json={
                        "model": "openai/gpt-4o-mini",
                        "messages": [{"role": "user", "content": prompt}],
                        "max_tokens": 2048,
                    }
                )
                if response.status_code == 200:
                    data = response.json()
                    content = data["choices"][0]["message"]["content"]
                    cleaned = content.replace("```json", "").replace("```", "").strip()
                    return json.loads(cleaned)
        except Exception as e:
            print(f"[OpenRouter Error] {e}")

    # Fallback to Gemini
    if GEMINI_API_KEY:
        try:
            async with httpx.AsyncClient(timeout=30.0) as client:
                response = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key={GEMINI_API_KEY}",
                    headers={"Content-Type": "application/json"},
                    json={"contents": [{"parts": [{"text": prompt}]}]}
                )
                if response.status_code == 200:
                    data = response.json()
                    content = data["candidates"][0]["content"]["parts"][0]["text"]
                    cleaned = content.replace("```json", "").replace("```", "").strip()
                    return json.loads(cleaned)
        except Exception as e:
            print(f"[Gemini Error] {e}")

    raise Exception("AI service unavailable")
