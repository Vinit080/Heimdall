# Authorized Windows pilot

Use only on a machine whose owner authorized this telemetry. In an operational workspace an administrator creates an endpoint source with the exact Windows hostname. Save the single-display key in an approved secret store. Use an isolated Python 3.12 environment and a verified HTTPS origin. Never use a public demo.

```powershell
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
$credential = Get-Credential -UserName sensor -Message "Enter the source key as password"
$env:HEIMDALL_SOURCE_KEY = $credential.GetNetworkCredential().Password
.\.venv\Scripts\python.exe heimdall_agent.py --api https://soc.example.org --once
Remove-Item Env:HEIMDALL_SOURCE_KEY
```

Omit --once for 30-second foreground reporting. Optional --watch C:\ApprovedLab checks modification times for the first 500 top-level files only, sends changed basenames and may miss short-lived activity. Repeat --process with specific names for opt-in process observations. No command lines, contents, persistence or inbound commands. CPU, memory and disk usage are percentages. The initial CPU sample may be unrepresentative. Heartbeat freshness is based on reception of valid endpoint telemetry.

Stop with Ctrl+C, revoke the source in Data Sources, clear the environment variable, and remove the dedicated environment and copied script after confirming their paths. Rotation requires updating the key and restarting. Rebuild any previous packaged executable only after review. Old agent/dist builds do not contain this collector.
