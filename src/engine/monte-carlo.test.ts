import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import type { DpMc, McCaseId, McCaseResult } from './monte-carlo.harness';

const N_TRIALS = 200_000;

const REPO_ROOT = path.resolve(import.meta.dirname, '../..');
const VITE_NODE = path.join(
  path.dirname(
    createRequire(import.meta.url).resolve('vite-node/package.json')
  ),
  'vite-node.mjs'
);
const CHILD = path.join(REPO_ROOT, 'src/engine/monte-carlo.child.ts');

// 子プロセスで runMcCase を実行し、結果を受け取る。本体のイベントループは止めない
async function runInChild(id: McCaseId): Promise<McCaseResult> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'mc146-'));
  const outFile = path.join(dir, 'out.json');
  try {
    return await new Promise<McCaseResult>((resolve, reject) => {
      const child = spawn(
        process.execPath,
        [VITE_NODE, '--options.transformMode.ssr=\\.wasm$', CHILD, id, outFile],
        { cwd: REPO_ROOT, stdio: ['ignore', 'pipe', 'pipe'] }
      );
      let stdout = '';
      let stderr = '';
      let settled = false;
      child.stdout?.setEncoding('utf8');
      child.stdout?.on('data', chunk => {
        stdout += chunk;
      });
      child.stderr?.setEncoding('utf8');
      child.stderr?.on('data', chunk => {
        stderr += chunk;
      });
      child.on('error', err => {
        if (settled) return;
        settled = true;
        reject(new Error(`子プロセスを起動できない: ${err.message}`));
      });
      child.on('close', (code, signal) => {
        if (settled) return;
        settled = true;
        if (code === null) {
          reject(
            new Error(
              `子プロセスがシグナル ${signal} で終了した\n${stderr.slice(-4000)}`
            )
          );
          return;
        }
        if (code !== 0) {
          reject(
            new Error(
              `子プロセスが終了コード ${code} で終了した\n${stderr.slice(-4000)}`
            )
          );
          return;
        }
        let parsed: McCaseResult;
        try {
          parsed = JSON.parse(fs.readFileSync(outFile, 'utf8')) as McCaseResult;
        } catch (err) {
          const reason = err instanceof Error ? err.message : String(err);
          const extra = stdout ? ` (stdout=${stdout.slice(-200)})` : '';
          reject(new Error(`子プロセスの結果を読めない: ${reason}${extra}`));
          return;
        }
        if (parsed.id !== id) {
          reject(new Error(`子プロセスの結果の id が違う: ${parsed.id}`));
          return;
        }
        resolve(parsed);
      });
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}

const expectMatch = (
  label: string,
  dp: DpMc['dp'],
  mc: DpMc['mc'],
  n: number
) => {
  const tpSe = Math.sqrt((dp.tenpai * (1 - dp.tenpai)) / n);
  const winSe = Math.sqrt((dp.win * (1 - dp.win)) / n);
  const zs = [
    Math.abs(mc.tenpai - dp.tenpai) / Math.max(tpSe, 1e-9),
    Math.abs(mc.win - dp.win) / Math.max(winSe, 1e-9),
    Math.abs(mc.ev - dp.ev) / Math.max(mc.evSe, 1e-9)
  ];
  console.log(
    `MC ${label}: DP(tp=${dp.tenpai.toFixed(4)} win=${dp.win.toFixed(4)} ev=${dp.ev.toFixed(1)}) MC(tp=${mc.tenpai.toFixed(4)} win=${mc.win.toFixed(4)} ev=${mc.ev.toFixed(1)}) z=${zs.map(z => z.toFixed(2)).join('/')}`
  );
  expect(Math.abs(mc.tenpai - dp.tenpai)).toBeLessThanOrEqual(
    Math.max(4 * tpSe, 1e-6)
  );
  expect(Math.abs(mc.win - dp.win)).toBeLessThanOrEqual(
    Math.max(4 * winSe, 1e-6)
  );
  expect(Math.abs(mc.ev - dp.ev)).toBeLessThanOrEqual(
    Math.max(4 * mc.evSe, 1e-6)
  );
};

describe.skipIf(!process.env.ENGINE_MC)(
  'F31-A5c: モンテカルロ統計的突き合わせ (n=200,000, T=18)',
  () => {
    it('F31-A5c: 構成A・B′(M=0)・B′+戻し(M=0)で DP とモンテカルロが 4σ 以内で一致し、ev が A ≤ B′ ≤ B′+戻し', async () => {
      const r = await runInChild('a5c-configs');
      if (r.id !== 'a5c-configs') throw new Error(`unexpected id: ${r.id}`);
      for (const h of r.hands) {
        for (const m of h.matches) {
          expectMatch(m.label, m.dp, m.mc, N_TRIALS);
        }
        expect(h.evs[1] as number).toBeGreaterThanOrEqual(
          (h.evs[0] as number) - 1e-9
        );
        expect(h.evs[2] as number).toBeGreaterThanOrEqual(
          (h.evs[1] as number) - 1e-9
        );
      }
    }, 1_800_000);

    it('F31-A5c: oneShantenSlack=true(1向聴の手は実効 M=1。S1 の2手)で DP と MC が一致し、2向聴以上では無影響', async () => {
      const r = await runInChild('a5c-one-shanten');
      if (r.id !== 'a5c-one-shanten') throw new Error(`unexpected id: ${r.id}`);
      for (const s of r.slack) {
        expect(s.ev).toBeCloseTo(s.baseEv, 9);
        expectMatch(s.match.label, s.match.dp, s.match.mc, N_TRIALS);
      }
      for (const n of r.noEffect) {
        expect(n.aEv).toBeCloseTo(n.bEv, 9);
      }
    }, 1_800_000);

    it('F31-A5c(Q18): 14枚入力で 共通 s_ref・対案S それぞれ DP と MC が一致する(各手の DP 上位2候補)', async () => {
      const r = await runInChild('a5c-q18-match');
      if (r.id !== 'a5c-q18-match') throw new Error(`unexpected id: ${r.id}`);
      for (const e of r.entries) {
        if (e.kind === 'log') {
          console.log(e.line);
        } else {
          expectMatch(e.label, e.dp, e.mc, N_TRIALS);
        }
      }
    }, 3_000_000);

    it('F31-A5c(Q18): T=3 で 制限なしモデル(diffSlack=99)との乖離を 共通 s_ref・対案S で比べる(14枚入力 C-01〜09、報告用)', async () => {
      const r = await runInChild('a5c-q18-unrestricted');
      if (r.id !== 'a5c-q18-unrestricted')
        throw new Error(`unexpected id: ${r.id}`);
      for (const line of r.logs) {
        console.log(line);
      }
    }, 3_000_000);
  }
);
