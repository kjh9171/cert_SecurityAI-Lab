#!/usr/bin/env python3
"""
GRC 스캔 워커 — 비파괴(read-only) 전용.

큐(grc:scan:jobs)에서 작업을 꺼내:
  1) nuclei — HTTP 기반 읽기 전용 템플릿 실행 (-no-interactsh로 OOB 제외, rate-limit으로 완화)
  2) nmap  — TCP connect 스캔 (-sT, 상위 50포트) 포트 노출 확인
결과는 /scan-results/<id>.json 파일과 redis 해시 grc:scan:status:<id> 에 기록된다.

파괴적 플래그(-tags intrusive, exploit 등)는 이 워커에 존재하지 않는다.
모든 타겟은 http(s) URL이어야 하며, nuclei에 URL을 그대로 전달한다.
"""

import json
import os
import subprocess
import sys
import time
from urllib.parse import urlparse

import redis

REDIS_URL = os.environ.get('REDIS_URL', 'redis://redis:6379')
QUEUE = 'grc:scan:jobs'
RESULTS_DIR = '/scan-results'

r = redis.from_url(REDIS_URL, decode_responses=True)


def run(cmd, timeout):
    try:
        return subprocess.run(cmd, capture_output=True, text=True, timeout=timeout)
    except subprocess.TimeoutExpired:
        return subprocess.CompletedProcess(cmd, 124, '', f'timeout after {timeout}s')


def process(job):
    job_id = job['id']
    target = job['target']
    status_key = f'grc:scan:status:{job_id}'

    parsed = urlparse(target)
    if parsed.scheme not in ('http', 'https'):
        r.hset(status_key, mapping={'status': 'failed', 'error': 'unsupported scheme'})
        return
    host = parsed.hostname or ''
    if not host:
        r.hset(status_key, mapping={'status': 'failed', 'error': 'missing host'})
        return

    r.hset(status_key, mapping={'status': 'running', 'startedAt': str(time.time())})

    # 1) nuclei — 읽기 전용 템플릿 (OOB/interactsh 비활성화)
    nuclei = run(
        [
            'nuclei', '-u', target, '-jsonl', '-silent',
            '-rate-limit', '50', '-timeout', '8', '-retries', '1',
            '-no-interactsh', '-severity', 'critical,high,medium,low',
        ],
        900,
    )

    # 2) nmap — TCP connect 스캔 (--top-ports 50)
    nmap = run(
        ['nmap', '-sT', '-Pn', '--top-ports', '50', '-T3', '-oX', '-', host],
        300,
    )

    result = {
        'id': job_id,
        'target': target,
        'nucleiJsonl': nuclei.stdout,
        'nucleiStderr': nuclei.stderr[-2000:],
        'nmapXml': nmap.stdout,
        'nmapStderr': nmap.stderr[-1000:],
        'finishedAt': time.time(),
    }
    os.makedirs(RESULTS_DIR, exist_ok=True)
    with open(os.path.join(RESULTS_DIR, f'{job_id}.json'), 'w') as f:
        json.dump(result, f)

    findings = [ln for ln in nuclei.stdout.splitlines() if ln.strip()]
    r.hset(
        status_key,
        mapping={'status': 'done', 'findings': str(len(findings)), 'finishedAt': str(time.time())},
    )
    r.expire(status_key, 60 * 60 * 24 * 30)  # 30일
    r.expire(f'grc:scan:resultfile:{job_id}', 60 * 60 * 24 * 30)


def main():
    print(f'[scanner] worker up — queue={QUEUE} redis={REDIS_URL}')
    while True:
        try:
            item = r.blpop(QUEUE, timeout=10)
            if not item:
                continue
            _, raw = item
            job = json.loads(raw)
            print(f"[scanner] job {job.get('id')} target={job.get('target')}")
            process(job)
            print(f"[scanner] job {job.get('id')} done")
        except redis.RedisError as e:
            print('[scanner] redis error:', e, file=sys.stderr)
            time.sleep(5)
        except Exception as e:  # noqa: BLE001 — 워커는 개별 작업 실패로 죽지 않는다
            print('[scanner] job error:', e, file=sys.stderr)


if __name__ == '__main__':
    main()
