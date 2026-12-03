import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';

// vite-node の子プロセスで重い同期計算を行い、結果の JSON を受け取る(Issue #188。#146 §3.4 と同じ方式)
export const REPO_ROOT = path.resolve(import.meta.dirname, '../..');

const VITE_NODE = path.join(
  path.dirname(
    createRequire(import.meta.url).resolve('vite-node/package.json')
  ),
  'vite-node.mjs'
);

/**
 * childPath を vite-node で起動する。引数は [inFile, outFile]。
 * request を inFile に JSON で書き、子が outFile に書いた JSON を parse して返す。
 */
export async function runViteNodeChild<Res>(
  childPath: string,
  request: unknown,
  tmpPrefix: string
): Promise<Res> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), tmpPrefix));
  const inFile = path.join(dir, 'in.json');
  const outFile = path.join(dir, 'out.json');
  try {
    fs.writeFileSync(inFile, JSON.stringify(request));
    return await new Promise<Res>((resolve, reject) => {
      const child = spawn(
        process.execPath,
        [
          VITE_NODE,
          '--options.transformMode.ssr=\\.wasm$',
          childPath,
          inFile,
          outFile
        ],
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
        let parsed: Res;
        try {
          parsed = JSON.parse(fs.readFileSync(outFile, 'utf8')) as Res;
        } catch (err) {
          const reason = err instanceof Error ? err.message : String(err);
          const extra = stdout ? ` (stdout=${stdout.slice(-200)})` : '';
          reject(new Error(`子プロセスの結果を読めない: ${reason}${extra}`));
          return;
        }
        resolve(parsed);
      });
    });
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
}
