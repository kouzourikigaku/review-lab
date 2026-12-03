# レビューラボ(review-lab)

発注者側の設計レビューを学ぶ教材。単元の一覧と、単元ごとの解説ページ(動かせる図・式・例題・チェックリスト)。Vite + React + TypeScript + Tailwind + KaTeX。**返答は日本語**。

## 作業を始める前に
- 引き継ぎの記録(作業の経緯・方針・定石・点検の道具・落とし穴)は Private のリポジトリ **kouzourikigaku/lab-notes** の `review-lab/` にある(まず HANDOFF.md、次に CLAUDE.md。点検の道具は tools/)。全部読んでから作業する。記録の更新もそちらへ commit・push する。
- **このリポジトリは公開**。コード・コメント・画面の文・コミットの文に、依頼の言葉の引用や、個人・職場・自宅に関わることを書かない。

## コマンド
`npm install` → `npm run dev` / `npm run build`(型チェック込み)/ `npm test`
main に push すると GitHub Actions が GitHub Pages(https://kouzourikigaku.github.io/review-lab/)に公開する。
