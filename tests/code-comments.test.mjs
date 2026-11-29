/**
 * 学习通作业助手 (Chaoxing Homework Assistant) v1.8.0
 * Copyright (c) 2026 七号玩家 (sevenplayer / Lsy). All rights reserved.
 * SPDX-License-Identifier: LicenseRef-Academic-NonCommercial-1.0
 * Powered by DeepSeek（AI 辅助开发）
 */
// 编程题检测 → 整份作业询问一次 → 记录选择
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = 'D:/dsh2/中间产物/学习通作业助手/测试证据/code-comments-test';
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
  r.questions = [{ qid: 'p1', type: 'short', stem: '编写函数实现字符串反转，给出完整 C 代码。', opts: [], blanks: [] }];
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
let job = jobs.get('1001');
ok(job.status === 'paused' && job.paused.kind === 'code-comments', '检测到编程题后暂停询问', job.status + '/' + (job.paused && job.paused.kind));
ok(job.paused.detectedProgramming === true, '标记检测到编程题');
ok(job.codeCommentChoice == null, '选择前不默认加/不加注释');
await orch.setCodeComments('1001', true);
const res = await orch.resumeWork('1001');
job = jobs.get('1001');
ok(job.codeCommentChoice === true, '记录选择：添加注释');
ok(res.outcome === 'paused' && job.paused.kind === 'review', '选择后继续到主观题确认', String(res.outcome));
const done = await orch.submitReview('1001');
ok(done.outcome === 'done' && jobs.get('1001').status === 'done', '确认后提交完成');

events.close();
console.log(`\n结果：${passed} 通过${process.exitCode ? '，有失败' : '，全部通过 ✓'}`);
fs.rmSync(ROOT, { recursive: true, force: true });
