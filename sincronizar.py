"""Compatibility entrypoint: regenerate active catalog and SEO pages. Requires Node.js."""
from pathlib import Path
import subprocess,sys
subprocess.run(['node',str(Path(__file__).resolve().parent/'scripts/sync-catalog.cjs'),*sys.argv[1:]],check=True)
