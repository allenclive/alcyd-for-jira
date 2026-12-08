# War Room Forge — Live Incident Command Center in Jira

**Built for Atlassian Codegeist 2026 by the ALCYD Team**

Turn any standard Jira issue into a live, structured SEV-1 incident command center powered by **Atlassian Forge UI Kit**, **Forge Storage**, and an **Atlassian Rovo Agent**.

* **Demo Video (3 min 09):** https://youtu.be/DRXLyo6iilo
* **Demo Jira Instance:** https://one-atlas-jqem.atlassian.net
* **Source Repository:** https://github.com/allenclive/alcyd-for-jira

## Key Features
* **One-Click SEV-1 Escalation & Bridge Activation:** Declare a SEV-1 incident inside Jira, activating a live timer, command status lock, and crisis bridge.
* **Real-Time Timeline in Forge Storage:** Every mitigation step and operational update is automatically timestamped and persisted in Atlassian Forge Storage.
* **AI Post-Mortem via Atlassian Rovo Agent:** One-click blameless post-mortem synthesis reading directly from Forge Storage.

## Public Forge Installation Link
Set-Location "D:\ALCYD\CODEGEIST\war-room-forge" $link = Get-Clipboard Add-Content "README.md" "`n## Public Forge Installation Link`n$link`n" -Encoding UTF8 git add README.md git commit -m "docs: add public Atlassian Forge installation link" git push 


## Public Forge Installation Link
alcyd-copy { Set-Location "D:\ALCYD\CODEGEIST\war-room-forge" $link = Get-Clipboard Add-Content "README.md" "`n## Public Forge Installation Link`n$link`n" -Encoding UTF8 git add README.md git commit -m "docs: add public Atlassian Forge installation link" git push } 

