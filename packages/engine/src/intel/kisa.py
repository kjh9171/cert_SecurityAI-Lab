"""KISA vulnerability RSS feed integration"""
import httpx
import xml.etree.ElementTree as ET

KISA_RSS_URL = "https://www.krcert.or.kr/rss/RssServlet"

async def fetch_kisa_feed() -> list:
    """Fetch KISA vulnerability advisory feed"""
    try:
        async with httpx.AsyncClient(timeout=10.0) as client:
            response = await client.get(KISA_RSS_URL)
            if response.status_code == 200:
                root = ET.fromstring(response.text)
                items = []
                for item in root.findall(".//item"):
                    items.append({
                        "title": item.findtext("title", ""),
                        "link": item.findtext("link", ""),
                        "published": item.findtext("pubDate", ""),
                        "description": item.findtext("description", ""),
                    })
                return items
    except Exception as e:
        print(f"[KISA Feed Error] {e}")
    return []
