import fs from 'node:fs';
import { MC_CASE_IDS, isMcCaseId, runMcCase } from './monte-carlo.harness';

// test:engine-mc の重い同期計算を、vitest のワーカーとは別のプロセスで行う入口(Issue #146)
// 使い方: vite-node --options.transformMode.ssr='\.wasm$' src/engine/monte-carlo.child.ts <caseId> <outFile>
const [caseId, outFile] = process.argv.slice(2);

if (caseId === undefined || !isMcCaseId(caseId)) {
  throw new Error(
    `不正な caseId: ${String(caseId)}(${MC_CASE_IDS.join('・')} のいずれか)`
  );
}
if (outFile === undefined || outFile === '') {
  throw new Error('outFile が指定されていない');
}

fs.writeFileSync(outFile, JSON.stringify(runMcCase(caseId)));
