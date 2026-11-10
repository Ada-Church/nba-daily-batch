# 要件

## 目的
- 転職活動で「IaCで主導した経験」を語れるようにする
- ECS / Docker / CLI / CDK の実操作経験を得る
- Kaggle March Madnessに向けたデータ分析の練習基盤にする

## 機能(フェーズ1:2026年11月)
- 毎日JST 17時ごろに前日の試合結果をballdontlie(Games API)から取得
- 生データをS3に保存
- 応援チームの勝敗・得失点・直近10試合を集計しS3に出力

## やらないこと(フェーズ1)
- ダッシュボード・可視化
- 選手スタッツ(有料プランが必要)
- 勝率予測(フェーズ2)

## 構成
EventBridge Scheduler → ECS RunTask(Fargate、パブリックサブネット)→ S3
ECR / CloudWatch Logs / SSM Parameter Store / AWS Budgets

## 制約
- 月額: AWSは数ドル以内、APIは月10ドル以内(現在は無料枠)
- 有料プランを解約しても処理が止まらない作りにする

## 期限
2026年11月30日にデプロイ到達