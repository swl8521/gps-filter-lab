import { describe, it, expect } from "vitest";
import { haversineDistance } from "./haversine";

describe("haversineDistance", () => {
  it("동일한 좌표 사이의 거리는 0m이다", () => {
    // Arrange: 입력값 준비
    const lat1 = 37.5;
    const lon1 = 126.5;
    const lat2 = 37.5;
    const lon2 = 126.5;

    // Act: 테스트 대상 함수 실행
    const result = haversineDistance(lat1, lon1, lat2, lon2);

    // Assert: 결과 검증
    expect(result).toBe(0);
  });

  it("적도에서 경도 90도 차이의 거리를 계산한다", () => {
    // Arrange: 입력값 준비
    const lat1 = 0;
    const lon1 = 0;
    const lat2 = 0;
    const lon2 = 90;

    // Act: 테스트 대상 함수 실행
    const result = haversineDistance(lat1, lon1, lat2, lon2);

    // Assert: 결과 검증
    expect(result).toBeCloseTo(10007543.398, 2);
  });

  it("지구 반대편 거리를 계산한다", () => {
    // Arrange: 입력값 준비
    const lat1 = 0;
    const lon1 = 0;
    const lat2 = 0;
    const lon2 = 180;

    // Act: 테스트 대상 함수 실행
    const result = haversineDistance(lat1, lon1, lat2, lon2);

    // Assert: 결과 검증
    expect(result).toBeCloseTo(20015086.796, 2);
  });

  it("날짜 변경선 통과를 계산한다", () => {
    // Arrange: 입력값 준비
    const lat1 = 0;
    const lon1 = 179;
    const lat2 = 0;
    const lon2 = -179;

    // Act: 테스트 대상 함수 실행
    const result = haversineDistance(lat1, lon1, lat2, lon2);

    // Assert: 결과 검증
    expect(result).toBeCloseTo(222389.853, 2);
  });

  it("북극에서 경도 변경을 계산한다", () => {
    // Arrange: 입력값 준비
    const lat1 = 90;
    const lon1 = 0;
    const lat2 = 90;
    const lon2 = 180;

    // Act: 테스트 대상 함수 실행
    const result = haversineDistance(lat1, lon1, lat2, lon2);

    // Assert: 결과 검증
    expect(result).toBeCloseTo(0, 2);
  });
});