import type { GpsPoint } from "../types/gps";
import { describe, it, expect } from "vitest";
import {
  calculateTimeDifference,
  calculateGpsSpeed,
  calculateGpsSpeedStats,
} from "./gpsSpeed";

interface MissingCoordinateTestCase {
  name: string;
  prevOverrides: Partial<GpsPoint>;
  currentOverrides: Partial<GpsPoint>;
}

function createGpsPoint(
  overrides: Partial<GpsPoint> = {}
): GpsPoint {
  const init: GpsPoint = {
    runId: "test-run",
    sequence: 0,
    recordedAt: 1000,
    rawLatitude: 0,
    rawLongitude: 0,
    filteredLatitude: 0,
    filteredLongitude: 0,
    accuracy: 5,
    altitude: null,
  };

  return {
    ...init,
    ...overrides
  };
}

describe("calculateTimeDifference", () => {
  it("정상 시간 차이", () => {
    const prev = createGpsPoint({
      recordedAt: 1000,
    });

    const current = createGpsPoint({
      recordedAt: 4000,
    });

    const result = calculateTimeDifference(prev, current);
    expect(result).toBe(3);
  });

  it("소수점 시간 차이", () => {
    const prev = createGpsPoint({
      recordedAt: 1000,
    });

    const current = createGpsPoint({
      recordedAt: 2500,
    });

    const result = calculateTimeDifference(prev, current);
    expect(result).toBe(1.5);
  });

  it("동일한 시간", () => {
    const prev = createGpsPoint({
      recordedAt: 1000,
    });

    const current = createGpsPoint({
      recordedAt: 1000,
    });

    const result = calculateTimeDifference(prev, current);
    expect(result).toBeNull();
  });

  it("역순 시간", () => {
    const prev = createGpsPoint({
      recordedAt: 4000,
    });

    const current = createGpsPoint({
      recordedAt: 1000,
    });

    const result = calculateTimeDifference(prev, current);
    expect(result).toBeNull();
  });
});

describe("calculateGpsSpeed", () => {
  it("정상적인 원본 GPS 속도를 계산한다", () => {
    const prev = createGpsPoint({
      recordedAt: 1000,
    });

    const current = createGpsPoint({
      recordedAt: 4000,
      rawLongitude: 0.0001,
    });

    const rawResult = calculateGpsSpeed(prev, current, "raw");
    expect(rawResult).toBeCloseTo(13.34339, 4);
  });

  it("동일 좌표에서 3초 경과를 계산한다", () => {
    const prev = createGpsPoint({
      recordedAt: 1000,
    });

    const current = createGpsPoint({
      recordedAt: 4000,
    });

    const rawResult = calculateGpsSpeed(prev, current, "raw");
    expect(rawResult).toBe(0);
  });

  it("동일한 타임스탬프를 계산한다", () => {
    const prev = createGpsPoint({
      recordedAt: 1000,
    });

    const current = createGpsPoint({
      recordedAt: 1000,
    });

    const rawResult = calculateGpsSpeed(prev, current, "raw");
    expect(rawResult).toBeNull();
  });

  it("역순 타임스탬프를 계산한다", () => {
    const prev = createGpsPoint({
      recordedAt: 4000,
    });

    const current = createGpsPoint({
      recordedAt: 1000,
    });

    const rawResult = calculateGpsSpeed(prev, current, "raw");
    expect(rawResult).toBeNull();
  });

  it.each<MissingCoordinateTestCase>([
    {
      name: "시작점 원본 위도 누락",
      prevOverrides: { rawLatitude: null },
      currentOverrides: {},
    },
    {
      name: "시작점 원본 경도 누락",
      prevOverrides: { rawLongitude: null },
      currentOverrides: {},
    },
    {
      name: "다음점 원본 위도 누락",
      prevOverrides: {},
      currentOverrides: { rawLatitude: null },
    },
    {
      name: "다음점 원본 경도 누락",
      prevOverrides: {},
      currentOverrides: { rawLongitude: null },
    },
  ])("$name", ({ prevOverrides, currentOverrides }) => {
    const prev = createGpsPoint({
      recordedAt: 1000,
      ...prevOverrides,
    });

    const current = createGpsPoint({
      recordedAt: 3000,
      ...currentOverrides,
    });
    const rawResult = calculateGpsSpeed(prev, current, "raw");
    expect(rawResult).toBeNull();
  });

  it("raw filtered 좌표 선택 테스트", () => {
    const prev = createGpsPoint({
      recordedAt: 1000,
    });

    const current = createGpsPoint({
      recordedAt: 4000,
      rawLongitude: 0.0002,
      filteredLongitude: 0.0001,
    });

    const rawResult = calculateGpsSpeed(prev, current, "raw");
    const filteredResult = calculateGpsSpeed(prev, current, "filtered");
    expect(rawResult).toBeCloseTo(26.68678, 4);
    expect(filteredResult).toBeCloseTo(13.34339, 4);
  });

  it("raw filtered 좌표 선택 테스트2", () => {
    const prev = createGpsPoint({
      recordedAt: 1000,
      rawLatitude: null,
    });

    const current = createGpsPoint({
      recordedAt: 4000,
      rawLongitude: 0.0002,
      filteredLongitude: 0.0001,
    });

    const rawResult = calculateGpsSpeed(prev, current, "raw");
    const filteredResult = calculateGpsSpeed(prev, current, "filtered");
    expect(rawResult).toBeNull();
    expect(filteredResult).toBeCloseTo(13.34339, 4);
  });
});

describe("calculateGpsSpeedStats", () => {
  it("빈 배열의 속도 통계를 계산한다", () => {
    const points: GpsPoint[] = [];

    const rawResult = calculateGpsSpeedStats(points, "raw");
    expect(rawResult).toEqual({
      averageSpeed: 0,
      maxSpeed: 0,
      validSegments: 0
    });
  });

  it("좌표가 하나뿐인 경우의 속도 통계를 계산한다", () => {
    const points = [createGpsPoint()];

    const rawResult = calculateGpsSpeedStats(points, "raw");
    expect(rawResult).toEqual({
      averageSpeed: 0,
      maxSpeed: 0,
      validSegments: 0
    });
  });

  it("모든 구간이 유효한 경우 속도 통계를 계산한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0003 })
    ];

    const rawResult = calculateGpsSpeedStats(points, "raw");
    expect(rawResult.averageSpeed).toBeCloseTo(20.01509, 4);
    expect(rawResult.maxSpeed).toBeCloseTo(26.68678, 4);
    expect(rawResult.validSegments).toBe(2);
  });

  it("무효 구간을 제외하고 속도 통계를 계산한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0002 }),
      createGpsPoint({ sequence: 3, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0004 })
    ];

    const rawResult = calculateGpsSpeedStats(points, "raw");
    expect(rawResult.averageSpeed).toBeCloseTo(20.015085, 4);
    expect(rawResult.maxSpeed).toBeCloseTo(26.68678, 4);
    expect(rawResult.validSegments).toBe(2);
  });

  it("모든 구간이 무효인 경우 속도 통계를 계산한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0.0002 }),
    ];

    const rawResult = calculateGpsSpeedStats(points, "raw");

    expect(rawResult).toEqual({
      averageSpeed: 0,
      maxSpeed: 0,
      validSegments: 0
    });
  });

  it("정지 구간을 포함하여 속도 통계를 계산한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0001 }),
    ];

    const rawResult = calculateGpsSpeedStats(points, "raw");
    expect(rawResult.averageSpeed).toBeCloseTo(6.671695, 4);
    expect(rawResult.maxSpeed).toBeCloseTo(13.34339, 4);
    expect(rawResult.validSegments).toBe(2);
  });

  it("좌표 유형에 따라 속도 통계를 계산한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0, filteredLatitude: 0, filteredLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0002, filteredLatitude: 0, filteredLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0006, filteredLatitude: 0, filteredLongitude: 0.0003 }),
    ];

    const rawResult = calculateGpsSpeedStats(points, "raw");
    const filteredResult = calculateGpsSpeedStats(points, "filtered");

    expect(rawResult.averageSpeed).toBeCloseTo(40.03017, 4);
    expect(rawResult.maxSpeed).toBeCloseTo(53.37356, 4);
    expect(rawResult.validSegments).toBe(2);

    expect(filteredResult.averageSpeed).toBeCloseTo(20.015085, 4);
    expect(filteredResult.maxSpeed).toBeCloseTo(26.68678, 4);
    expect(filteredResult.validSegments).toBe(2);
  });
});