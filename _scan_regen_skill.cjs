const fs = require('fs');
const path = require('path');
const dir = 'C:/Users/Derus/Documents/Codex/2026-10-09/vam/outputs/PMD-Idle-Workspace/PMDOSetup/PMDO/Data/Skill';
for (const f of fs.readdirSync(dir)) {
    if (!f.endsWith('.json')) continue;
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    if (raw.includes('regeneration.json')) {
        try {
            const j = JSON.parse(raw.replace(/^﻿/, '')).Object;
            if (j.Released) console.log(' ', String(j.IndexNum).padStart(3), j.Name.DefaultText);
        } catch (e) { /* ignore */ }
    }
}
