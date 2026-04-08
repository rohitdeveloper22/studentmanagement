/**
 * storage.js  v6.0
 * NEW: getStorageSize(), exportCSV(), storage warning in saveDB, stricter importJSON
 */
const Storage = (() => {
  const KEY            = 'chordstar_db';
  const THEME_KEY      = 'chordstar_theme';
  const ONBOARDING_KEY = 'chordstar_onboarding_done';
  const STORAGE_WARN_BYTES = 4_200_000;

  const DEFAULT_DB = {
    students: [], tasks: [], progress: [], progress_history: [],
    attendance: [], fee_records: [],
    schedules: [], syllabus: [], class_ratings: [], skill_levels: []
  };

  function getDB() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT_DB);
      const p = JSON.parse(raw);
      return {
        students:         Array.isArray(p.students)         ? p.students         : [],
        tasks:            Array.isArray(p.tasks)            ? p.tasks            : [],
        progress:         Array.isArray(p.progress)         ? p.progress         : [],
        progress_history: Array.isArray(p.progress_history) ? p.progress_history : [],
        attendance:       Array.isArray(p.attendance)       ? p.attendance       : [],
        fee_records:      Array.isArray(p.fee_records)      ? p.fee_records      : [],
        schedules:        Array.isArray(p.schedules)        ? p.schedules        : [],
        syllabus:         Array.isArray(p.syllabus)         ? p.syllabus         : [],
        class_ratings:    Array.isArray(p.class_ratings)    ? p.class_ratings    : [],
        skill_levels:     Array.isArray(p.skill_levels)     ? p.skill_levels     : []
      };
    } catch (e) {
      console.warn('ChordStar: DB corrupted, resetting.', e);
      return structuredClone(DEFAULT_DB);
    }
  }

  function saveDB(db) {
    try {
      const str = JSON.stringify(db);
      if (str.length > STORAGE_WARN_BYTES) {
        window.dispatchEvent(new CustomEvent('cs-storage-warn', { detail: { bytes: str.length } }));
      }
      localStorage.setItem(KEY, str);
      return true;
    } catch (e) {
      console.error('ChordStar: Save failed.', e);
      window.dispatchEvent(new CustomEvent('cs-storage-full'));
      return false;
    }
  }

  function getStorageSize() {
    try {
      const str = localStorage.getItem(KEY) || '';
      const usedBytes = new Blob([str]).size;
      const limitBytes = 5_000_000;
      return { usedBytes, usedKB: Math.round(usedBytes/1024), limitBytes, percent: Math.min(100,Math.round(usedBytes/limitBytes*100)) };
    } catch { return { usedBytes:0, usedKB:0, limitBytes:5_000_000, percent:0 }; }
  }

  function exportJSON() {
    const db=getDB(), blob=new Blob([JSON.stringify(db,null,2)],{type:'application/json'}), url=URL.createObjectURL(blob);
    const a=document.createElement('a'); a.href=url; a.download=`chordstar_backup_${new Date().toISOString().slice(0,10)}.json`; a.click(); URL.revokeObjectURL(url);
  }

  function exportCSV() {
    const db=getDB();
    const SKILL=['Beginner','Elementary','Intermediate','Advanced','Expert'];
    const rows=[['Name','Phone','Status','Fee Amount','Fee Status','Skill Level','Attended','Missed','Attendance %','Tasks Done','Tasks Pending','Enrolled Since']];
    db.students.forEach(s=>{
      const att=db.attendance.filter(a=>a.student_id===s.id);
      const attd=att.filter(a=>a.type==='attended').length, misd=att.filter(a=>a.type==='missed').length;
      const tasks=db.tasks.filter(t=>t.student_id===s.id);
      const sl=db.skill_levels.find(x=>x.student_id===s.id);
      rows.push([s.name, s.phone||'', s.status||'active', s.fee_amount||0, s.fee_status||'unpaid',
        SKILL[sl?sl.level:0]||'Beginner', attd, misd, att.length?Math.round(attd/att.length*100)+'%':'—',
        tasks.filter(t=>t.status==='done').length, tasks.filter(t=>t.status==='pending').length,
        s.created_at?s.created_at.slice(0,10):'']);
    });
    const csv=rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(',')).join('\n');
    const blob=new Blob([csv],{type:'text/csv'}), url=URL.createObjectURL(blob);
    const a=document.createElement('a'); a.href=url; a.download=`chordstar_students_${new Date().toISOString().slice(0,10)}.csv`; a.click(); URL.revokeObjectURL(url);
  }

  function importJSON(jsonStr) {
    try {
      const p=JSON.parse(jsonStr);
      if (!Array.isArray(p.students)) return {ok:false,error:'Invalid file: missing students.'};
      if (!Array.isArray(p.tasks))    return {ok:false,error:'Invalid file: missing tasks.'};
      if (p.students.length>0 && !p.students.every(s=>s.id&&s.name)) return {ok:false,error:'File has corrupted student records.'};
      ['progress','progress_history','attendance','fee_records','schedules','syllabus','class_ratings','skill_levels']
        .forEach(k=>{if(!Array.isArray(p[k]))p[k]=[];});
      saveDB(p);
      return {ok:true, count:{students:p.students.length, tasks:p.tasks.length}};
    } catch { return {ok:false,error:'Could not parse file. Make sure it is a valid ChordStar backup.'}; }
  }

  function getTheme()          { return localStorage.getItem(THEME_KEY)||'dark'; }
  function setTheme(t)         { localStorage.setItem(THEME_KEY,t); }
  function getOnboardingDone() { return localStorage.getItem(ONBOARDING_KEY)==='1'; }
  function setOnboardingDone() { localStorage.setItem(ONBOARDING_KEY,'1'); }

  return { getDB, saveDB, exportJSON, exportCSV, importJSON, getTheme, setTheme,
           getOnboardingDone, setOnboardingDone, getStorageSize };
})();
