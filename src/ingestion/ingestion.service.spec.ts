import { PinoLogger } from 'nestjs-pino';
import { AppConfigService } from '../config/config.service';
import { VehicleRepository } from '../persistence/vehicle.repository';
import { IngestionService } from './ingestion.service';
import { VpicClient } from './vpic.client';

describe('IngestionService', () => {
  const logger = {
    setContext: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    info: jest.fn(),
  } as unknown as PinoLogger;

  const makeConfig = (
    overrides: Partial<AppConfigService['ingest']> = {},
  ): AppConfigService =>
    ({
      isTest: false,
      ingest: {
        onStartup: false,
        force: false,
        concurrency: 2,
        makesLimit: 2,
        ...overrides,
      },
    }) as AppConfigService;

  it('skips ingestion when data already exists and force is false', async () => {
    const getAllMakes = jest.fn();
    const vpicClient = {
      getAllMakes,
      getVehicleTypesForMakeId: jest.fn(),
    } as unknown as VpicClient;

    const vehicleRepository = {
      countMakes: jest.fn().mockResolvedValue(10),
      upsertMakeWithTypes: jest.fn(),
    } as unknown as VehicleRepository;

    const service = new IngestionService(
      makeConfig(),
      vpicClient,
      vehicleRepository,
      logger,
    );

    await expect(service.run(false)).resolves.toEqual({
      processed: 0,
      failed: 0,
      skipped: true,
    });
    expect(getAllMakes).not.toHaveBeenCalled();
  });

  it('ingests makes with bounded concurrency and continues on failures', async () => {
    const upsertMakeWithTypes = jest.fn().mockResolvedValue(undefined);
    const vpicClient = {
      getAllMakes: jest.fn().mockResolvedValue([
        { makeId: 1, makeName: 'A' },
        { makeId: 2, makeName: 'B' },
        { makeId: 3, makeName: 'C' },
      ]),
      getVehicleTypesForMakeId: jest
        .fn()
        .mockResolvedValueOnce([{ typeId: 1, typeName: 'Car' }])
        .mockRejectedValueOnce(new Error('network'))
        .mockResolvedValueOnce([{ typeId: 2, typeName: 'Truck' }]),
    } as unknown as VpicClient;

    const vehicleRepository = {
      countMakes: jest.fn().mockResolvedValue(0),
      upsertMakeWithTypes,
    } as unknown as VehicleRepository;

    const service = new IngestionService(
      makeConfig({ makesLimit: 3, force: true }),
      vpicClient,
      vehicleRepository,
      logger,
    );

    await expect(service.run(true)).resolves.toEqual({
      processed: 2,
      failed: 1,
      skipped: false,
    });

    expect(upsertMakeWithTypes).toHaveBeenCalledTimes(2);
  });
});
