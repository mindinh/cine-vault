import { HealthService } from './health.service';

describe('HealthService', () => {
  const service = new HealthService();

  it('returns ok status and service name', () => {
    expect(service.getStatus()).toEqual({
      status: 'ok',
      service: 'cine-vault-api',
    });
  });

  it('returns API version and service name', () => {
    expect(service.getVersion()).toEqual({
      version: '1.0.0',
      service: 'cine-vault-api',
    });
  });
});
