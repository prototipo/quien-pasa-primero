export interface Progress {
    correct: number;
    total: number;
}
const KEY = 'cruces-v1'; // Keep statistics from all previous releases.
export function readStats(): Progress {
    try {
        const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
        if (saved && Number.isInteger(saved.correct) && Number.isInteger(saved.total) && saved.correct >= 0 && saved.total >= saved.correct)
            return saved;
    }
    catch { }
    return { correct: 0, total: 0 };
}
export function writeStats(stats: Progress): void { try {
    localStorage.setItem(KEY, JSON.stringify(stats));
}
catch { } }
