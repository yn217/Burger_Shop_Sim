# Screenshot prototype views headless at 1672x941 and build compare images vs mockups.
# Usage: python tools/shoot.py [view ...]   (outputs to $SHOOT_OUT or ./.shots)
import subprocess, sys, os
from PIL import Image
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("SHOOT_OUT", os.path.join(ROOT, ".shots"))
os.makedirs(OUT, exist_ok=True)
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
MAP = {"title": "00_title", "recipe": "01_burger_development", "product": "02_product_development", "operation": "03_store_operation",
       "map": "04_city_map", "tasting": "05_taste_result", "dashboard": "06_store_dashboard", "report": "07_daily_report",
       "inventory": "08_inventory", "staff": "09_staff_management", "research": "10_research_events",
       "events": "events/11_event_festival_calendar"}
views = sys.argv[1:] or list(MAP)
base = os.environ.get("SHOOT_URL", "http://localhost:8732/prototype/index.html")
for v in views:
    shot = os.path.join(OUT, v + ".png")
    subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars", "--force-device-scale-factor=1",
                    "--window-size=1672,941", "--virtual-time-budget=2500", "--screenshot=" + shot, base + "#view=" + v],
                   check=True, capture_output=True)
    a = Image.open(shot).convert("RGB").resize((1672, 941))
    b = Image.open(os.path.join(ROOT, "assets", "mockups", MAP[v] + ".png")).convert("RGB")
    Image.blend(a, b, 0.5).save(os.path.join(OUT, v + "_blend.png"))
    sbs = Image.new("RGB", (1672, 941 * 2)); sbs.paste(b, (0, 0)); sbs.paste(a, (0, 941))
    sbs.resize((1254, 1412)).save(os.path.join(OUT, v + "_sbs.jpg"), quality=85)
    print("shot", v)
