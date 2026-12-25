// What is not released yet: the snow course (run-peak.js), what only it needs, and its files. test/peak.mjs sees to it that nothing which is released asks for one of them
export const kept=f=>/^(run-peak|grey|snow|peak-(air|const|land|rock|trees|town|clouds))\.js$/.test(f)||/^assets-peak(\/|$)/.test(f);
