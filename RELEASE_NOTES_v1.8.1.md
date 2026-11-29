# v1.8.1 · 学习通作业助手

> 修复 v1.8.0 的两个 GitHub Issue。

## 修复

- **作业列表刷新 TypeError**：修复 `String(await page.url()).catch(...)` 把 `.catch` 挂在字符串上的问题；两个作业列表兜底分支不再 100% 崩溃。
- **session 反向同步**：浏览器已有有效 Cookie，但本地 session 无法解密时，自动把浏览器 Cookie 同步回 session；修复 listWorks / downloadAttachments / submitAnswers 等 HTTP 路径误报“登录态失效”。
- **编程题误判**：
  - 检测改为源码附件、明确代码特征、明确写代码要求三类强信号；
  - 纯理论题干出现“实现/运行/函数”不再判定为编程题；
  - 整份作业只有客观题时，跳过“是否添加注释”询问。

## 题型适配说明

并非所有题型都适配。如果遇到某些题目卡住、多次尝试后仍然无法完成，请停止并清空该任务，到学习通里手动完成；不要反复自动提交。

## 安装

1. 下载 `chaoxing-homework-assistant_v1.8.1_windows.zip`，解压到普通文件夹。
2. 首次双击 `01_环境准备（首次）.cmd`。
3. 双击 `02_启动.cmd`，填写 DeepSeek API Key 与学习通账号。
4. 用完双击 `03_停止服务.cmd`。

## 文件校验（SHA-256）

```
chaoxing-homework-assistant_v1.8.1_windows.zip  5a1fd17973cc227c944d7186fbb42ce5e8415b35eee35d582d96f0ea8c963d31
chaoxing-homework-assistant_v1.8.1_source.zip   2a59a06de47a406905ebd5eb65824b599d5b8cc252abedab89bf8667e4150b49
```
