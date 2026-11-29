import type { GpsPoint } from "../types/gps";
import { describe, it, expect } from "vitest";
import { detectSpeedOutliers } from "./gpsOutliers";
import { createGpsPoint } from "../test/factories/gpsPointFactory";
import { calculateGpsSpeed } from "./gpsSpeed";

// toBeCloseTo 정밀도
// 2 0.005
// 3 0.0005
// 4 0.00005
// 5 0.000005

describe("detectSpeedOutliers", () => {
  it("빈 배열에서는 이상 속도를 탐지하지 않는다", () => {
    const points: GpsPoint[] = [];

    const result = detectSpeedOutliers(points, "raw", 25);
    expect(result.length).toBe(0);
  });

  it("좌표가 하나뿐이면 이상 속도를 탐지하지 않는다", () => {
    const points = [createGpsPoint()];
    const result = detectSpeedOutliers(points, "raw", 25);
    expect(result.length).toBe(0);
  });

  it("모든 속도가 기준 미만이면 이상 속도를 탐지하지 않는다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0002 })
    ];
    const result = detectSpeedOutliers(points, "raw", 25);
    expect(result).toHaveLength(0);
  });

  it("기준을 초과하는 구간만 탐지한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0003 })
    ];

    const result = detectSpeedOutliers(points, "raw", 25);

    expect(result).toHaveLength(1);
    expect(result.at(0)?.sequence).toBe(2);
    expect(result.at(0)?.recordedAt).toBe(7000);
    expect(result.at(0)?.speed).toBeCloseTo(26.68678, 4);
    expect(result.at(0)?.type).toBe("raw");
  });

  it("속도가 임계값과 동일하면 이상 속도를 탐지하지 않는다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001 }),
    ];

    const threshold = calculateGpsSpeed(points[0], points[1], "raw");

    if (threshold === null) {
      throw new Error("테스트 데이터의 속도를 계산할 수 없습니다.");
    }

    const result = detectSpeedOutliers(points, "raw", threshold);
    expect(result).toHaveLength(0);
  });

  it("무효 구간을 제외하고 이후의 이상 속도를 탐지한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0002 }),
      createGpsPoint({ sequence: 3, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0004 })
    ];

    const result = detectSpeedOutliers(points, "raw", 25);
    expect(result).toHaveLength(1);
    expect(result.at(0)?.sequence).toBe(3);
    expect(result.at(0)?.recordedAt).toBe(7000);
    expect(result.at(0)?.speed).toBeCloseTo(26.68678, 4);
    expect(result.at(0)?.type).toBe("raw");
  });

  it("좌표 유형에 따라 서로 다른 이상 속도 구간을 탐지한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0, filteredLatitude: 0, filteredLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0003, filteredLatitude: 0, filteredLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0004, filteredLatitude: 0, filteredLongitude: 0.0004 }),
    ];

    const rawResult = detectSpeedOutliers(points, "raw", 25);
    const filteredResult = detectSpeedOutliers(points, "filtered", 25);

    expect(rawResult).toHaveLength(1);
    expect(rawResult.at(0)?.sequence).toBe(1);
    expect(rawResult.at(0)?.recordedAt).toBe(4000);
    expect(rawResult.at(0)?.speed).toBeCloseTo(40.03017, 4);
    expect(rawResult.at(0)?.type).toBe("raw");

    expect(filteredResult).toHaveLength(1);
    expect(filteredResult.at(0)?.sequence).toBe(2);
    expect(filteredResult.at(0)?.recordedAt).toBe(7000);
    expect(filteredResult.at(0)?.speed).toBeCloseTo(40.03017, 4);
    expect(filteredResult.at(0)?.type).toBe("filtered");
  });

  it("여러 이상 속도 구간을 누락 없이 입력 순서대로 반환한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0003 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0004 }),
      createGpsPoint({ sequence: 3, recordedAt: 10000, rawLatitude: 0, rawLongitude: 0.0006 })
    ];

    const result = detectSpeedOutliers(points, "raw", 25);

    expect(result).toHaveLength(2);

    expect(result.at(0)?.sequence).toBe(1);
    expect(result.at(0)?.recordedAt).toBe(4000);
    expect(result.at(0)?.speed).toBeCloseTo(40.03017, 4);
    expect(result.at(0)?.type).toBe("raw");

    expect(result.at(1)?.sequence).toBe(3);
    expect(result.at(1)?.recordedAt).toBe(10000);
    expect(result.at(1)?.speed).toBeCloseTo(26.68678, 4);
    expect(result.at(1)?.type).toBe("raw");
  });
});