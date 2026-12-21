"""Generate and validate an entire plan ZIP using an independent reader."""
from pathlib import Path
import tempfile, subprocess, zipfile, xml.etree.ElementTree as ET
root=Path(__file__).resolve().parents[1]
with tempfile.TemporaryDirectory() as temp:
    path=Path(temp)/"workouts.zip"
    js="""import {createTrainingPlan,workoutZip} from './dist/training-plan.mjs';
import {writeFileSync} from 'node:fs';
const plan=createTrainingPlan({planFtp:250,weekHours:4,rideDays:4,planWeeks:8,goal:"five"});
writeFileSync(process.argv[1],workoutZip(plan));"""
    subprocess.run(["node","--input-type=module","-e",js,str(path)],cwd=root,check=True)
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        assert len(archive.namelist())==32
        for name in archive.namelist():
            assert name.endswith(".zwo")
            doc=ET.fromstring(archive.read(name))
            assert doc.tag=="workout_file" and doc.findtext("sportType")=="bike"
print("32 workout files: valid ZIP CRCs and XML structure.")
