#!/usr/bin/env python3
"""Run the bundled repair-check without installing it."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from repair_check.cli import main
sys.argv[0] = "repair-check"
sys.exit(main())
