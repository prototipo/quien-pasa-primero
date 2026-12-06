export type Counts = { correct:number; total:number };
export interface Progress {
    correct: number;
    total: number;
    modes?: Record<string, Counts>;
    cases?: Record<string, Counts>;
    topics?: Record<string, Counts>;
}
const KEY = 'cruces-v1'; // Keep statistics from all previous releases.
export function readStats(): Progress {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
        if (saved && Number.isInteger(saved.correct) && Number.isInteger(saved.total) && saved.correct >= 0 && saved.total >= saved.correct)
            return {correct:saved.correct,total:saved.total,...Object.fromEntries(['modes','cases','topics'].map(key=>[key,Object.fromEntries(Object.entries(saved[key] && typeof saved[key]==='object'?saved[key]:{}).filter(([,v])=>{const c=v as Counts;return c && Number.isInteger(c.correct)&&Number.isInteger(c.total)&&c.correct>=0&&c.total>=c.correct;}))]))};
    }
    catch { }
    return { correct: 0, total: 0 };
}
export function writeStats(stats: Progress): void { try {
    localStorage.setItem(KEY, JSON.stringify(stats));
}
catch { } }
