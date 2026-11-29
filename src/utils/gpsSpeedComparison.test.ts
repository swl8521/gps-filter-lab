import type { GpsPoint } from "../types/gps";
import { describe, it, expect } from "vitest";
import { compareSpeedOutliers } from "./gpsSpeedComparison";
import { createGpsPoint } from "../test/factories/gpsPointFactory";

describe("compareSpeedOutliers", () => {
  it("빈 배열에서는 이상 속도 비교 결과를 반환하지 않는다", () => {
    const points: GpsPoint[] = [];
    const result = compareSpeedOutliers(points, 25);
    expect(result.length).toBe(0);
  });

  it("좌표가 하나뿐이면 이상 속도 비교 결과를 반환하지 않는다", () => {
    const points = [createGpsPoint()];
    const result = compareSpeedOutliers(points, 25);
    expect(result.length).toBe(0);
  });

  it("원본과 필터링 속도가 모두 기준 미만이면 비교 결과를 반환하지 않는다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0, filteredLatitude: 0, filteredLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001, filteredLatitude: 0, filteredLongitude: 0.00005 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0002, filteredLatitude: 0, filteredLongitude: 0.0001 }),
    ];

    const result = compareSpeedOutliers(points, 25);
    expect(result.length).toBe(0);
  });

  it("원본 속도만 기준을 초과하면 resolved로 분류한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0, filteredLatitude: 0, filteredLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0003, filteredLatitude: 0, filteredLongitude: 0.0001 }),
    ];

    const result = compareSpeedOutliers(points, 25);

    expect(result.length).toBe(1);
    expect(result.at(0)?.sequence).toBe(1);
    expect(result.at(0)?.recordedAt).toBe(4000);
    expect(result.at(0)?.rawSpeed).toBeCloseTo(40.03017, 4);
    expect(result.at(0)?.filteredSpeed).toBeCloseTo(13.34339, 4);
    expect(result.at(0)?.status).toBe("resolved");
  });

  it("원본과 필터링 속도가 모두 기준을 초과하면 remaining으로 분류한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0, filteredLatitude: 0, filteredLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0003, filteredLatitude: 0, filteredLongitude: 0.0002 }),
    ];

    const result = compareSpeedOutliers(points, 25);

    expect(result.length).toBe(1);
    expect(result.at(0)?.sequence).toBe(1);
    expect(result.at(0)?.recordedAt).toBe(4000);
    expect(result.at(0)?.rawSpeed).toBeCloseTo(40.03017, 4);
    expect(result.at(0)?.filteredSpeed).toBeCloseTo(26.68678, 4);
    expect(result.at(0)?.status).toBe("remaining");
  });

  it("필터링 속도만 기준을 초과하면 introduced로 분류한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0, filteredLatitude: 0, filteredLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001, filteredLatitude: 0, filteredLongitude: 0.0003 }),
    ];

    const result = compareSpeedOutliers(points, 25);

    expect(result.length).toBe(1);
    expect(result.at(0)?.sequence).toBe(1);
    expect(result.at(0)?.recordedAt).toBe(4000);
    expect(result.at(0)?.rawSpeed).toBeCloseTo(13.34339, 4);
    expect(result.at(0)?.filteredSpeed).toBeCloseTo(40.03017, 4);
    expect(result.at(0)?.status).toBe("introduced");
  });

  it("여러 이상 속도 비교 상태가 혼합된 경우 각각 올바르게 분류한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0, filteredLatitude: 0, filteredLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0003, filteredLatitude: 0, filteredLongitude: 0.0001 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0006, filteredLatitude: 0, filteredLongitude: 0.0003 }),
      createGpsPoint({ sequence: 3, recordedAt: 10000, rawLatitude: 0, rawLongitude: 0.0007, filteredLatitude: 0, filteredLongitude: 0.0006 }),
    ];

    const result = compareSpeedOutliers(points, 25);

    expect(result.length).toBe(3);
    expect(result.at(0)?.sequence).toBe(1);
    expect(result.at(0)?.recordedAt).toBe(4000);
    expect(result.at(0)?.rawSpeed).toBeCloseTo(40.03017, 4);
    expect(result.at(0)?.filteredSpeed).toBeCloseTo(13.34339, 4);
    expect(result.at(0)?.status).toBe("resolved");

    expect(result.at(1)?.sequence).toBe(2);
    expect(result.at(1)?.recordedAt).toBe(7000);
    expect(result.at(1)?.rawSpeed).toBeCloseTo(40.03017, 4);
    expect(result.at(1)?.filteredSpeed).toBeCloseTo(26.68678, 4);
    expect(result.at(1)?.status).toBe("remaining");

    expect(result.at(2)?.sequence).toBe(3);
    expect(result.at(2)?.recordedAt).toBe(10000);
    expect(result.at(2)?.rawSpeed).toBeCloseTo(13.34339, 4);
    expect(result.at(2)?.filteredSpeed).toBeCloseTo(40.03017, 4);
    expect(result.at(2)?.status).toBe("introduced");
  });

  it("원본 속도를 계산할 수 없는 구간은 비교 결과에서 제외한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0, filteredLatitude: 0, filteredLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: null, rawLongitude: 0.0001, filteredLatitude: 0, filteredLongitude: 0.0003 }),
    ];

    const result = compareSpeedOutliers(points, 25);

    expect(result.length).toBe(0);
  });

  it("비교 결과를 sequence 기준 오름차순으로 반환한다", () => {
    const points = [
      createGpsPoint({ sequence: 0, recordedAt: 1000, rawLatitude: 0, rawLongitude: 0, filteredLatitude: 0, filteredLongitude: 0 }),
      createGpsPoint({ sequence: 1, recordedAt: 4000, rawLatitude: 0, rawLongitude: 0.0001, filteredLatitude: 0, filteredLongitude: 0.0003 }),
      createGpsPoint({ sequence: 2, recordedAt: 7000, rawLatitude: 0, rawLongitude: 0.0004, filteredLatitude: 0, filteredLongitude: 0.0006 }),
      createGpsPoint({ sequence: 3, recordedAt: 10000, rawLatitude: 0, rawLongitude: 0.0007, filteredLatitude: 0, filteredLongitude: 0.0007 }),
    ];

    const result = compareSpeedOutliers(points, 25);
    expect(result.map(item => item.sequence)).toEqual([1, 2, 3]);
  });
});