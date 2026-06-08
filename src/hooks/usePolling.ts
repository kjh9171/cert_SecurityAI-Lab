'use client';

import { useEffect, useRef, useState, useCallback } from 'react';

interface PollingOptions<T> {
  /** 폴링 간격 (ms) */
  interval?: number;
  /** 폴링 중단 조건 */
  stopCondition?: (data: T) => boolean;
  /** 최대 폴링 횟수 (기본: 200회 ≈ 10분) */
  maxAttempts?: number;
  /** 시작 전 지연 (ms) */
  initialDelay?: number;
}

interface PollingResult<T> {
  data: T | null;
  error: Error | null;
  loading: boolean;
  isComplete: boolean;
  attempts: number;
  stop: () => void;
}

/**
 * 주기적으로 API를 폴링하는 훅.
 * stopCondition이 true를 반환하거나 maxAttempts에 도달하면 자동으로 중단됩니다.
 */
export function usePolling<T>(
  fetchFn: () => Promise<T>,
  options: PollingOptions<T> = {}
): PollingResult<T> {
  const {
    interval = 3000,
    stopCondition = () => false,
    maxAttempts = 200,
    initialDelay = 0,
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<Error | null>(null);
  const [loading, setLoading] = useState(true);
  const [isComplete, setIsComplete] = useState(false);
  const [attempts, setAttempts] = useState(0);

  const attemptsRef = useRef(0);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const mountedRef = useRef(true);
  const fetchFnRef = useRef(fetchFn);

  // fetchFn이 변경될 때마다 ref 업데이트 (useCallback로 감싸지 않은 경우 대비)
  useEffect(() => {
    fetchFnRef.current = fetchFn;
  }, [fetchFn]);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    attemptsRef.current = 0;
    setAttempts(0);
    setLoading(true);
    setIsComplete(false);
    setError(null);

    const executePoll = async () => {
      if (!mountedRef.current) return;
      if (attemptsRef.current >= maxAttempts) {
        if (mountedRef.current) {
          setError(new Error('최대 폴링 횟수를 초과했습니다.'));
          setLoading(false);
          setIsComplete(true);
        }
        return;
      }

      try {
        const result = await fetchFnRef.current();
        if (!mountedRef.current) return;

        setData(result);
        setAttempts(++attemptsRef.current);

        if (stopCondition(result)) {
          setIsComplete(true);
          setLoading(false);
          stop();
        }
      } catch (err) {
        if (!mountedRef.current) return;
        setError(err instanceof Error ? err : new Error('폴링 중 오류 발생'));
        setLoading(false);
        setIsComplete(true);
        stop();
      }
    };

    // 초기 지연 후 첫 실행
    const startTimer = setTimeout(() => {
      executePoll();
      // 주기적 실행
      intervalRef.current = setInterval(executePoll, interval);
    }, initialDelay);

    return () => {
      mountedRef.current = false;
      clearTimeout(startTimer);
      stop();
    };
  }, [interval, maxAttempts, initialDelay, stop, stopCondition]);

  return { data, error, loading, isComplete, attempts, stop };
}
