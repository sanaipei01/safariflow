import { distanceMeters } from './distance';

describe('distanceMeters', () => {
  const cbd = { latitude: -1.2864, longitude: 36.8172 };
  const thika = { latitude: -1.0332, longitude: 37.0693 };

  it('is zero for the same place', () => {
    expect(distanceMeters(cbd, cbd)).toBe(0);
  });

  it('measures Nairobi CBD to Thika as about 40 km', () => {
    const km = distanceMeters(cbd, thika) / 1000;

    expect(km).toBeGreaterThan(38);
    expect(km).toBeLessThan(42);
  });
});