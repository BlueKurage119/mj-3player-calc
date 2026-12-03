import fs from 'node:fs';
import type { Input } from '../core/input';
import type { Rule } from '../core/rule';
import type { Table } from '../core/table';
import { computeEngine } from './compute';
import { computeReference } from './reference.test-util';
import type { EngineOptions, EngineResponse } from './types';

// engine.test の参照実装との一致(F31-A5d-ref-28p12377s)の重い同期計算を、vitest のワーカーとは別のプロセスで行う入口(Issue #188)
// 使い方: vite-node --options.transformMode.ssr='\.wasm$' src/engine/reference-match.child.ts <inFile> <outFile>
export interface RefMatchRequest {
  table: Table;
  input: Input;
  rule: Rule;
  remainingDraws: number;
  options: EngineOptions;
}

export interface RefMatchResult {
  res: EngineResponse;
  ref: { tenpai: number; win: number; ev: number };
}

const [inFile, outFile] = process.argv.slice(2);

if (
  inFile === undefined ||
  inFile === '' ||
  outFile === undefined ||
  outFile === ''
) {
  throw new Error('inFile と outFile を指定する');
}

const req = JSON.parse(fs.readFileSync(inFile, 'utf8')) as RefMatchRequest;

const res = computeEngine({
  id: 500,
  table: req.table,
  input: req.input,
  rule: req.rule,
  remainingDraws: req.remainingDraws,
  options: req.options
});
const ref = computeReference(
  req.table,
  req.input,
  req.rule,
  req.remainingDraws,
  req.options
);

const result: RefMatchResult = { res, ref };
fs.writeFileSync(outFile, JSON.stringify(result));
