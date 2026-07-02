import os

replacements = [
    ("CyberTrap 2.0", "Heimdall"),
    ("CyberTrap", "Heimdall"),
    ("cybertrap", "heimdall"),
    ("<title>frontend</title>", "<title>Heimdall</title>")
]

files_to_check = [
    r"e:\ThreatNexus\README.md",
    r"e:\ThreatNexus\backend\tests\test_threats.py",
    r"e:\ThreatNexus\backend\tests\test_intel.py",
    r"e:\ThreatNexus\backend\tests\test_honeypot.py",
    r"e:\ThreatNexus\backend\tests\test_health.py",
    r"e:\ThreatNexus\backend\tests\test_dashboard.py",
    r"e:\ThreatNexus\backend\tests\test_cases.py",
    r"e:\ThreatNexus\backend\tests\test_auth.py",
    r"e:\ThreatNexus\backend\tests\test_ai.py",
    r"e:\ThreatNexus\backend\app\api\health.py",
    r"e:\ThreatNexus\frontend\src\pages\auth\Register.tsx",
    r"e:\ThreatNexus\frontend\src\layouts\MainLayout.tsx",
    r"e:\ThreatNexus\frontend\src\pages\auth\Login.tsx",
    r"e:\ThreatNexus\frontend\index.html"
]

for file_path in files_to_check:
    if os.path.exists(file_path):
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
            
        new_content = content
        for old, new in replacements:
            new_content = new_content.replace(old, new)
            
        if new_content != content:
            with open(file_path, 'w', encoding='utf-8') as f:
                f.write(new_content)
            print(f"Updated {file_path}")
