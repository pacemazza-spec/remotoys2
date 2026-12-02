"""Compatibilidad con el comando anterior. Requiere Node.js 20+."""
from pathlib import Path
import subprocess
subprocess.run(["node", "scripts/build.cjs"], cwd=Path(__file__).resolve().parent, check=True)
