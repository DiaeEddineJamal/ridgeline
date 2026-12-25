// What is not released yet: the snow course (run-peak.js), what only it needs, and its files. the clouds (peak-clouds.js, peak-const.js) are loaded by whoever has RUN.CLOUDSEA and lie among the rest. test/peak.mjs sees to it that nothing which is released asks for one of them
export const kept=f=>/^(run-peak|grey|snow|peak-(air|land|rock|trees|town))\.js$/.test(f)||/^assets-peak(\/|$)/.test(f);
