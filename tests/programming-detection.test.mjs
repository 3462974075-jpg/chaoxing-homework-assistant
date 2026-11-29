/**
 * 学习通作业助手 (Chaoxing Homework Assistant) v1.8.1
 * Copyright (c) 2026 七号玩家 (sevenplayer / Lsy). All rights reserved.
 * SPDX-License-Identifier: LicenseRef-Academic-NonCommercial-1.0
 * Powered by DeepSeek（AI 辅助开发）
 */
// 回归 Issue #2：纯理论客观题含“实现/运行/函数”不应判为编程题
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = 'D:/dsh2/中间产物/学习通作业助手/测试证据/programming-detection-test';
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
const fakeCx = await createCx({});
const baseOpen = fakeCx.openWork.bind(fakeCx);
fakeCx.openWork = async (work) => {
  const r = await baseOpen(work);
  r.questions = [
    { qid: 't1', type: 'single', stem: '其实现工厂机械化所采用的动力是（ ）', opts: [{ key: 'A', text: '蒸汽' }, { key: 'B', text: '电力' }], blanks: [] },
    { qid: 't2', type: 'single', stem: '系统运行状况的有效监控属于（ ）', opts: [{ key: 'A', text: '感知' }, { key: 'B', text: '执行' }], blanks: [] },
    { qid: 't3', type: 'single', stem: '函数关系在控制系统中的作用是（ ）', opts: [{ key: 'A', text: '描述' }, { key: 'B', text: '执行' }], blanks: [] },
  ];
  r.attachments = [];
  return r;
};
const jobs = new JobStore();
const events = new EventHub();
const orch = new Orchestrator({
  config: { ...DEFAULT_CONFIG, autoSubmit: true, codeCommentMode: 'ask' },
  events, jobs,
  loadSecrets: async () => ({}),
  saveConfig: () => {},
  cxFactory: async () => fakeCx,
  engineFactory: async () => createEngine({}),
});
await orch.refresh({});
await orch.run(['1001']);
const job = jobs.get('1001');
ok(!(job.status === 'paused' && job.paused && job.paused.kind === 'code-comments'), '纯理论客观题不进入编程注释询问', job.status + '/' + (job.paused && job.paused.kind));
ok(job.status === 'done', '纯理论客观题正常完成', job.status);
ok(job.codeCommentChoice == null, '没有写入编程注释选择');

events.close();
console.log(`\n结果：${passed} 通过${process.exitCode ? '，有失败' : '，全部通过 ✓'}`);
fs.rmSync(ROOT, { recursive: true, force: true });
