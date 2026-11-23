# 進捗

## 作業開始時にやること
- aws sso login --profile nba-dev
- Docker Desktopの起動(Dockerを使う場合)
- npm / npx / cdk は infra/ で、git / docker / python はルートで実行する
- PowerShellでは npx → npx.cmd、npm → npm.cmd

## 完了
- 2026-11-05 APIキー取得、curlで疎通確認
- 2026-11-10 利用規約確認、リポジトリ作成、AGENTS.md・docs作成
- 2026-11-10 app/fetch_games.py で指定日の試合をJSON保存(ローカル)、Dockerイメージ化
- 2026-11-11 Node.js v24へ更新、IAM Identity Center(SSO)設定、旧アクセスキー無効化
- 2026-11-11 CDKプロジェクト作成、cdk bootstrap、S3バケットをデプロイ
- 2026-11-19 .gitattributes で改行コードをLFに統一
- 2026-11-21 ECRリポジトリを作成し、CLIでイメージをpush
- 2026-11-21 fetch_games.py をS3保存に対応、APIキーをSSM Parameter Storeに登録
- 2026-11-21 VPC(パブリックサブネット×2、NATなし)とセキュリティグループを作成
- 2026-11-22 ECSクラスター、Fargateタスク定義、CloudWatch Logsを作成
- 2026-11-22 run-task でECSからS3への保存とログ出力を確認
- 2026-11-23 EventBridge Schedulerで毎日17時(JST)の自動実行を設定

## 次にやること
- 11/24 17時以降:スケジュール実行の結果を確認(S3に 2026-11-23.json があるか、ログにエラーがないか)
- AWS BudgetsをCDKで作成
- 集計処理(応援チームの勝敗・得失点・直近10試合)
- README(構成図、設計判断、コスト試算、やらないこと)

## 12月以降に回すもの
- GitHub Actions(OIDC)での自動デプロイ

## 改善点(後回し)
- Amazon ECR Credential Helper を導入し、docker login を不要にする(現在はconfig.jsonにトークンを平文保存。トークンは12時間で失効)
- S3のゲートウェイ型VPCエンドポイントを追加(無料。S3への通信をAWSネットワーク内で完結させる)
- タスクロールのS3書き込み権限を raw/* に限定する