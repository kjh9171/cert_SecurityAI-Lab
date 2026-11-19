# 격리된 스캔 워커 (Phase 6b)
# - 비파괴 모드만 지원 (읽기 전용 HTTP 체크 + TCP 연결 포트 스캔)
# - Redis 큐에서 작업을 꺼내 nuclei/nmap을 실행하고 결과를 /scan-results 에 저장
FROM projectdiscovery/nuclei:latest AS nuclei

FROM python:3.12-alpine
RUN apk add --no-cache nmap && mkdir -p /scan-results /app
COPY --from=nuclei /usr/local/bin/nuclei /usr/local/bin/nuclei
RUN pip install --no-cache-dir redis==5.2.1
# 템플릿 사전 설치 (nuclei는 첫 실행 시 자동 설치도 하지만 이미지에서 미리 확보)
RUN nuclei -update-templates || true
WORKDIR /app
COPY worker.py .
CMD ["python", "-u", "worker.py"]
