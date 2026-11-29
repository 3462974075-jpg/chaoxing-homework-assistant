/**
 * 学习通作业助手 (Chaoxing Homework Assistant) v1.8.0
 * Copyright (c) 2026 七号玩家 (sevenplayer / Lsy). All rights reserved.
 * SPDX-License-Identifier: LicenseRef-Academic-NonCommercial-1.0
 * Powered by DeepSeek（AI 辅助开发）
 */
// 附件下载失败必须暂停、不得凭空答题；零成功不允许跳过
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const ROOT = 'D:/dsh2/中间产物/学习通作业助手/测试证据/attachment-failure-test';
fs.rmSync(ROOT, { recursive: true, force: true });
fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
process.env.CX_APP_ROOT = ROOT;
process.env.CX_FAKE_DOWNLOAD_FAIL = '1';

const { Orchestrator } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/app/orchestrator.mjs').href);
const { DEFAULT_CONFIG } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/app/config.mjs').href);
const { EventHub } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/app/events.mjs').href);
const { JobStore } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/app/jobs.mjs').href);
const { createCx } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/tests/fake/cx.mjs').href);
const { createEngine } = await import(pathToFileURL('D:/dsh2/中间产物/学习通作业助手/tests/fake/engine.mjs').href);

let passed = 0;
const ok = (c, n, d = '') => { if (c) { passed += 1; console.log('  ✓ ' + n); } else { console.error('  ✗ ' + n + ' ' + d); process.exitCode = 1; } };
const jobs = new JobStore();
const events = new EventHub();
const orch = new Orchestrator({
  config: { ...DEFAULT_CONFIG, autoSubmit: true },
  events, jobs,
  loadSecrets: async () => ({}),
  saveConfig: () => {},
  cxFactory: async () => createCx({}),
  engineFactory: async () => createEngine({}),
});
await orch.refresh({});
await orch.run(['1002']);
let job = jobs.get('1002');
ok(job.status === 'paused' && job.paused.kind === 'download', '附件失败后暂停在下载步骤', job.status + '/' + (job.paused && job.paused.kind));
ok(job.attachmentDownloadFailures === 1, '累计失败次数 +1');
ok(job.paused.canSkipAttachments === false && job.paused.downloadSuccess === 0, '零成功时跳过不可用');
ok(!job.steps.some((s) => s.name === 'fill' || s.name === 'submit'), '没有进入填写/提交步骤');
let rejected = false;
try { await orch.allowPartialAttachments('1002'); } catch { rejected = true; }
ok(rejected, '零成功时跳过接口被拒绝');

// 部分成功：可跳过缺失附件继续
process.env.CX_FAKE_DOWNLOAD_FAIL = '0';
process.env.CX_FAKE_DOWNLOAD_PARTIAL = '1';
await orch.resumeWork('1002');
job = jobs.get('1002');
ok(job.paused && job.paused.kind === 'download' && job.paused.canSkipAttachments === true, '部分成功时允许跳过', JSON.stringify(job.paused));
await orch.allowPartialAttachments('1002');
await orch.resumeWork('1002');
job = jobs.get('1002');
ok(job.partialAttachments === true, '跳过后标记部分附件');
process.env.CX_FAKE_DOWNLOAD_PARTIAL = '0';
await orch.resumeWork('1002');
job = jobs.get('1002');
ok(job.attachmentDownloadFailures === 0, '下载成功后累计失败清零');
ok(job.paused && job.paused.kind === 'materials', '附件空文件时仍会暂停，不凭空作答', job.paused && job.paused.kind);

events.close();
console.log(`\n结果：${passed} 通过${process.exitCode ? '，有失败' : '，全部通过 ✓'}`);
fs.rmSync(ROOT, { recursive: true, force: true });
