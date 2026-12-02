import { directionsUrl, distanceMeters, formatDistance, mapUrl } from './distance';

const cbd = { latitude: -1.2864, longitude: 36.8172 };
const thika = { latitude: -1.0332, longitude: 37.0693 };

describe('distance', () => {
  it('measures the distance between two places', () => {
    expect(distanceMeters(cbd, cbd)).toBe(0);
    // Nairobi CBD to Thika is about 40 km in a straight line
    expect(distanceMeters(cbd, thika)).toBeGreaterThan(38_000);
    expect(distanceMeters(cbd, thika)).toBeLessThan(42_000);
  });

  it('writes short distances in metres and long ones in kilometres', () => {
    expect(formatDistance(347)).toBe('350 m');
    expect(formatDistance(2410)).toBe('2.4 km');
  });

  it('builds walking directions from where the passenger is to the stage', () => {
    const url = directionsUrl(cbd, thika);

    expect(url).toContain('origin=-1.2864,36.8172');
    expect(url).toContain('destination=-1.0332,37.0693');
    expect(url).toContain('travelmode=walking');
  });

  it('builds a map that holds both places', () => {
    const url = mapUrl(cbd, thika);

    expect(url).toContain('marker=-1.0332,37.0693');
    expect(url).toContain('bbox=36.8132,-1.2904,37.0733,-1.0292');
  });
});