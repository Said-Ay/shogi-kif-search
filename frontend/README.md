# shogi-kif-search フロントエンド

棋譜の登録、対局一覧、盤面の再生、同一局面の検索を React と TypeScript で実装しています。
画面の部品には Mantine、開発サーバーとビルドには Vite を使っています。

## 開発サーバーを起動する

棋譜の登録や検索を試す場合は、先に[データベースと API を起動](../README.md#2-データベースと-api-を起動する)してください。
開発サーバーは `/api` へのリクエストを `http://127.0.0.1:8000` に転送します。

Node.js 24 系と npm を用意し、`frontend/` で次のコマンドを実行します。

```bash
npm ci
npm run dev
```

起動後、ブラウザで [http://localhost:5173/](http://localhost:5173/) を開きます。

## チェックとビルド

| コマンド               | 内容                                          |
| ---------------------- | --------------------------------------------- |
| `npm run format:check` | Prettier で書式を確認                         |
| `npm run format`       | Prettier で整形                               |
| `npm run lint`         | ESLint で静的解析                             |
| `npm run typecheck`    | TypeScript の型チェック                       |
| `npm test`             | Vitest でテストを実行                         |
| `npm run build`        | 型チェック後、配布用ファイルを `dist/` に出力 |

## 画面と処理の対応

[App.tsx](src/App.tsx) では、URL の `game` パラメーターに対局 ID があれば再生画面を、なければ登録フォームと対局一覧を表示します。
`?game=<対局ID>&move=<手数>` のように手数も指定すると、その局面から再生できます。

| 画面や処理                   | 主なファイル                                                                                                                                        |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| 棋譜の入力と文字コードの判定 | [UploadForm.tsx](src/components/UploadForm.tsx)、[decodeKif.ts](src/shogi/decodeKif.ts)                                                             |
| 送信前の匿名化               | [stripPersonalInfo.ts](src/shogi/stripPersonalInfo.ts)                                                                                              |
| 自分から見た勝敗の判定       | [gameResult.ts](src/shogi/gameResult.ts)                                                                                                            |
| 対局一覧と検索結果の表示     | [GameList.tsx](src/components/GameList.tsx)、[PositionSearch.tsx](src/components/PositionSearch.tsx)、[GameTable.tsx](src/components/GameTable.tsx) |
| 手数の管理と盤面の再生       | [useGamePlayback.ts](src/components/useGamePlayback.ts)、[sfen.ts](src/shogi/sfen.ts)、[GamePlayer.tsx](src/components/GamePlayer.tsx)              |
| API の呼び出しと応答の型     | [api.ts](src/api.ts)                                                                                                                                |
| 局面の URL とブラウザの履歴  | [navigation.ts](src/navigation.ts)                                                                                                                  |

盤と駒の画像については[出典とライセンス](public/shogi-images/README.md)を参照してください。
