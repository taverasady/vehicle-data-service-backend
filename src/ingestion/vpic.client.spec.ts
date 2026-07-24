import { PinoLogger } from 'nestjs-pino';
import { AppConfigService } from '../config/config.service';
import { NetworkError } from '../common/errors/domain.errors';
import { VpicClient } from './vpic.client';

describe('VpicClient', () => {
  const config = {
    vpic: {
      baseUrl: 'https://example.test/api/vehicles',
      requestTimeoutMs: 1000,
      maxRetries: 1,
      retryBaseDelayMs: 1,
    },
  } as AppConfigService;

  const logger = {
    setContext: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  } as unknown as PinoLogger;

  const originalFetch = global.fetch;

  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('fetches and transforms all makes', async () => {
    const xml = `<?xml version="1.0"?>
      <Response>
        <Results>
          <AllVehicleMakes>
            <Make_ID>440</Make_ID>
            <Make_Name>ASTON MARTIN</Make_Name>
          </AllVehicleMakes>
        </Results>
      </Response>`;

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(xml),
    });

    const client = new VpicClient(config, logger);
    await expect(client.getAllMakes()).resolves.toEqual([
      { makeId: 440, makeName: 'ASTON MARTIN' },
    ]);

    expect(global.fetch).toHaveBeenCalledWith(
      'https://example.test/api/vehicles/getallmakes?format=XML',
      expect.objectContaining({ method: 'GET' }),
    );
  });

  it('fetches vehicle types for a make id', async () => {
    const xml = `<?xml version="1.0"?>
      <Response>
        <Results>
          <VehicleTypesForMakeIds>
            <VehicleTypeId>2</VehicleTypeId>
            <VehicleTypeName>Passenger Car</VehicleTypeName>
          </VehicleTypesForMakeIds>
        </Results>
      </Response>`;

    global.fetch = jest.fn().mockResolvedValue({
      ok: true,
      text: () => Promise.resolve(xml),
    });

    const client = new VpicClient(config, logger);
    await expect(client.getVehicleTypesForMakeId(440)).resolves.toEqual([
      { typeId: 2, typeName: 'Passenger Car' },
    ]);
  });

  it('retries and then throws NetworkError', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('boom'));

    const client = new VpicClient(config, logger);
    await expect(client.getAllMakes()).rejects.toBeInstanceOf(NetworkError);
    expect(global.fetch).toHaveBeenCalledTimes(2);
  });
});
