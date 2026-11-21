"""指定日のNBA試合結果をballdontlie APIから取得し、JSONで保存する。

保存先:
- 環境変数 S3_BUCKET があれば S3 に保存
- なければ OUTPUT_DIR(既定: data)配下のローカルファイルに保存
"""
import argparse
import json
import os
import time
from datetime import date, datetime, timedelta
from pathlib import Path
from zoneinfo import ZoneInfo

import boto3
import requests
from dotenv import load_dotenv

API_URL = "https://api.balldontlie.io/v1/games"
MAX_RETRIES = 3
RETRY_WAIT_SECONDS = 15  # 無料枠は5リクエスト/分


def default_target_date() -> str:
    """米国東部時間での「昨日」を返す(APIの試合日付は米国基準のため)。"""
    now_et = datetime.now(ZoneInfo("America/New_York"))
    return (now_et.date() - timedelta(days=1)).isoformat()


def request_with_retry(api_key: str, params: dict) -> requests.Response:
    """429(レート制限)のときだけ待って再試行する。それ以外のエラーは即座に例外にする。"""
    for attempt in range(1, MAX_RETRIES + 1):
        resp = requests.get(
            API_URL, headers={"Authorization": api_key}, params=params, timeout=30
        )
        if resp.status_code == 429 and attempt < MAX_RETRIES:
            time.sleep(RETRY_WAIT_SECONDS)
            continue
        resp.raise_for_status()
        return resp


def fetch_games(api_key: str, target_date: str) -> list[dict]:
    """カーソル方式のページングをたどり、指定日の全試合を取得する。"""
    games = []
    cursor = None
    while True:
        params = {"dates[]": target_date, "per_page": 100}
        if cursor is not None:
            params["cursor"] = cursor
        body = request_with_retry(api_key, params).json()
        games.extend(body["data"])
        cursor = body.get("meta", {}).get("next_cursor")
        if cursor is None:
            return games


def save_games(games: list[dict], target_date: str) -> str:
    """S3またはローカルに保存し、保存先を返す。"""
    body = json.dumps(games, ensure_ascii=False, indent=2)
    key = f"raw/games/{target_date}.json"

    bucket = os.environ.get("S3_BUCKET")
    if bucket:
        boto3.client("s3").put_object(
            Bucket=bucket,
            Key=key,
            Body=body.encode("utf-8"),
            ContentType="application/json",
        )
        return f"s3://{bucket}/{key}"

    out_path = Path(os.environ.get("OUTPUT_DIR", "data")) / key
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(body, encoding="utf-8")
    return str(out_path)


def main() -> None:
    load_dotenv()
    parser = argparse.ArgumentParser()
    parser.add_argument("--date", default=default_target_date(), help="YYYY-MM-DD(米国日付)")
    args = parser.parse_args()
    date.fromisoformat(args.date)  # 日付の形式チェック

    api_key = os.environ["BALLDONTLIE_API_KEY"]
    games = fetch_games(api_key, args.date)
    location = save_games(games, args.date)

    final = sum(1 for g in games if g.get("status_state") == "final")
    print(f"{args.date}: {len(games)} games ({final} final) -> {location}")


if __name__ == "__main__":
    main()