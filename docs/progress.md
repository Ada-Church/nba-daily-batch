## 完了
- 2026-11-05 APIキー取得、curlで疎通確認
- 2026-11-10 利用規約確認、リポジトリ作成、AGENTS.md・docs作成
- 2026-11-10 app/fetch_games.py で指定日の試合をJSON保存(ローカル実行)
- 2026-11-10 Dockerイメージ化、docker runで同じ処理を実行
- 2026-11-11 Node.js v24へ更新、IAM Identity Center(SSO)設定、旧アクセスキー無効化
- 2026-11-11 CDKでS3バケット(データ保存用)を定義・デプロイ(RETAIN、パブリックアクセスブロック、SSE-S3、HTTPS強制)
- 2026-11-21 fetch_games.py をS3保存に対応(環境変数 S3_BUCKET で切り替え)、ローカルからS3保存を確認
- 2026-11-21 APIキーをSSM Parameter Store(SecureString)にCLIで登録、イメージを再push
- 2026-11-22 ECSクラスター、Fargateタスク定義(0.25vCPU/512MiB)、CloudWatch Logs(2週間保持)をCDKで作成
  - APIキーはSSMからシークレットとして注入、タスクロールにS3への書き込み(PutObject)のみ許可
- 2026-11-22 CLIで run-task を実行し、ECSからS3への保存とCloudWatch Logsへの出力を確認

## 作業開始時にやること
- aws sso login --profile nba-dev
- Docker Desktopの起動(Dockerを使う場合)

## 次にやること
- .gitattributes で改行コードをLFに統一
- ECRリポジトリをCDKで作成し、Dockerイメージをpush