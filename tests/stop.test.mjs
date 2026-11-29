/**
 * 学习通作业助手 (Chaoxing Homework Assistant) v1.8.1
 * Copyright (c) 2026 七号玩家 (sevenplayer / Lsy). All rights reserved.
 * SPDX-License-Identifier: LicenseRef-Academic-NonCommercial-1.0
 * Powered by DeepSeek（AI 辅助开发）
 */
// 停止必须取消当前任务，不能继续填写/提交
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = 'D:/dsh2/中间产物/学习通作业助手/测试证据/stop-test';
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
process.env.CX_APP_ROOT = ROOT;

const { Orchestrator } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/app/orchestrator.mjs').href);
const { DEFAULT_CONFIG } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/app/config.mjs').href);
const { EventHub } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/app/events.mjs').href);
const { JobStore } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/app/jobs.mjs').href);
const { createCx } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/tests/fake/cx.mjs').href);
const { createEngine } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/tests/fake/engine.mjs').href);

let passed = 0;
const ok = (c, n, d = '') => { if (c) { passed += 1; console.log('  ✓ ' + n); } else { console.error('  ✗ ' + n + ' ' + d); process.exitCode = 1; } };
const baseEngine = await createEngine({});
let started = false;
let cancelCalled = false;
const engine = {
  ...baseEngine,
  async cancel() { cancelCalled = true; return { ok: true }; },
  async solveObjective() {
    started = true;
    await new Promise((r) => setTimeout(r, 1200));
    return { ok: true, answers: { q1: 'A', q2: 'ABC', q3: ['分隔符'] }, sources: [] };
  },
};
const jobs = new JobStore();
const events = new EventHub();
const orch = new Orchestrator({
  config: { ...DEFAULT_CONFIG, autoSubmit: true },
  events, jobs,
  loadSecrets: async () => ({}),
  saveConfig: () => {},
  cxFactory: async () => createCx({}),
  engineFactory: async () => engine,
});
await orch.refresh({});
const runPromise = orch.run(['1001']);
const t0 = Date.now();
while (!started && Date.now() - t0 < 5000) await new Promise((r) => setTimeout(r, 50));
orch.stopQueue();
const res = await runPromise;
const job = jobs.get('1001');
ok(started, 'AI 求解已开始');
ok(cancelCalled, '停止调用了 engine.cancel()');
ok(job.status === 'paused' && job.paused.kind === 'stopped', '停止后状态为已停止', job.status + '/' + (job.paused && job.paused.kind));
ok(!job.steps.some((s) => s.name === 'fill' || s.name === 'submit'), '停止后没有填写/提交');
ok(res && res.paused === 1 && res.failed === 0, '运行结果为暂停而非失败', JSON.stringify(res));

events.close();
console.log(`\n结果：${passed} 通过${process.exitCode ? '，有失败' : '，全部通过 ✓'}`);
fs.rmSync(ROOT, { recursive: true, force: true });
