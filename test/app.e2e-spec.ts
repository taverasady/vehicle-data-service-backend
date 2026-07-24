import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import request from 'supertest';
import { App } from 'supertest/types';
import { Repository } from 'typeorm';
import { AppModule } from '../src/app.module';
import { IngestionService } from '../src/ingestion/ingestion.service';
import { VpicClient } from '../src/ingestion/vpic.client';
import { MakeEntity } from '../src/persistence/entities/make.entity';
import { VehicleTypeEntity } from '../src/persistence/entities/vehicle-type.entity';

type GraphqlMakesResponse = {
  data?: {
    makes: Array<{
      makeId: number;
      makeName: string;
      vehicleTypes: Array<{ typeId: number; typeName: string }>;
    }>;
  };
  errors?: unknown[];
};

describe('Vehicle data GraphQL (e2e)', () => {
  let app: INestApplication<App>;
  let ingestionService: IngestionService;
  let makeRepository: Repository<MakeEntity>;
  let vehicleTypeRepository: Repository<VehicleTypeEntity>;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    process.env.INGEST_ON_STARTUP = 'false';
    process.env.LOG_LEVEL = 'silent';
    process.env.DATABASE_HOST = process.env.DATABASE_HOST ?? 'localhost';
    process.env.DATABASE_PORT = process.env.DATABASE_PORT ?? '5432';
    process.env.DATABASE_USER = process.env.DATABASE_USER ?? 'vehicles';
    process.env.DATABASE_PASSWORD = process.env.DATABASE_PASSWORD ?? 'vehicles';
    process.env.DATABASE_NAME = process.env.DATABASE_NAME ?? 'vehicles';
    process.env.DATABASE_SYNCHRONIZE = 'true';

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(VpicClient)
      .useValue({
        getAllMakes: jest.fn().mockResolvedValue([
          { makeId: 440, makeName: 'ASTON MARTIN' },
          { makeId: 441, makeName: 'TESLA' },
        ]),
        getVehicleTypesForMakeId: jest
          .fn()
          .mockImplementation((makeId: number) => {
            if (makeId === 440) {
              return Promise.resolve([
                { typeId: 2, typeName: 'Passenger Car' },
                {
                  typeId: 7,
                  typeName: 'Multipurpose Passenger Vehicle (MPV)',
                },
              ]);
            }
            return Promise.resolve([{ typeId: 2, typeName: 'Passenger Car' }]);
          }),
      })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    ingestionService = app.get(IngestionService);
    makeRepository = app.get(getRepositoryToken(MakeEntity));
    vehicleTypeRepository = app.get(getRepositoryToken(VehicleTypeEntity));

    await vehicleTypeRepository.clear();
    await makeRepository.clear();
  });

  afterAll(async () => {
    await app.close();
  });

  it('ingests mocked vPIC data and serves it over GraphQL', async () => {
    const result = await ingestionService.run(true);
    expect(result).toEqual({ processed: 2, failed: 0, skipped: false });

    const response = await request(app.getHttpServer())
      .post('/graphql')
      .send({
        query: `
          query GetMakes($name: String) {
            makes(name: $name) {
              makeId
              makeName
              vehicleTypes {
                typeId
                typeName
              }
            }
          }
        `,
        variables: { name: 'TESLA' },
      })
      .expect(200);

    const body = response.body as GraphqlMakesResponse;
    expect(body.errors).toBeUndefined();
    expect(body.data?.makes).toEqual([
      {
        makeId: 441,
        makeName: 'TESLA',
        vehicleTypes: [{ typeId: 2, typeName: 'Passenger Car' }],
      },
    ]);
  });
});
