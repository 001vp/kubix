"""Compatibility entry point for the three original function scenarios."""
import runpy
from pathlib import Path
s = runpy.run_path(str(Path(__file__).parent / "tests" / "studio.py"))
s["main"]([s["functions"]])
