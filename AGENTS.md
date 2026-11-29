# AGENTS.md

このフォルダは Codex と Claude Code が同時に作業しています。作業を始める前、そしてコミットする前に必ず [docs/agent_coordination.md](docs/agent_coordination.md) を読んでください。

- ファイル担当: `prototype/index.html` `prototype/css/**` `prototype/js/**` `prototype/scoring.js` `prototype/master_data.js` `prototype/placeholder/**` `tools/**` は Claude 担当。`prototype/assets/**` `assets/asset_manifest*.json` は Codex 担当。`docs/**` `data/**` `assets/mockups/**` は共有（変更したら連絡欄に一行）。
- 共有フォルダでは `rebase` `checkout` `switch` `reset` `push` をしない。コミットは自分の担当ファイルだけを `git add <path>` で明示する（`git add -A` / `git add .` 禁止）。
- 相手への依頼・連絡は `docs/agent_coordination.md` の「依頼」「連絡」欄に日時と名前つきで書く。
