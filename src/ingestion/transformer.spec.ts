import {
  transformMakesXml,
  transformVehicleTypesXml,
  parseXml,
} from './transformer';
import {
  TransformationError,
  XmlParseError,
} from '../common/errors/domain.errors';

const makesXml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Count>2</Count>
  <Message>Results returned successfully</Message>
  <Results>
    <AllVehicleMakes>
      <Make_ID>440</Make_ID>
      <Make_Name>ASTON MARTIN</Make_Name>
    </AllVehicleMakes>
    <AllVehicleMakes>
      <Make_ID>441</Make_ID>
      <Make_Name>TESLA</Make_Name>
    </AllVehicleMakes>
  </Results>
</Response>`;

const vehicleTypesXml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Count>2</Count>
  <Message>Results returned successfully</Message>
  <Results>
    <VehicleTypesForMakeIds>
      <VehicleTypeId>2</VehicleTypeId>
      <VehicleTypeName>Passenger Car</VehicleTypeName>
    </VehicleTypesForMakeIds>
    <VehicleTypesForMakeIds>
      <VehicleTypeId>7</VehicleTypeId>
      <VehicleTypeName>Multipurpose Passenger Vehicle (MPV)</VehicleTypeName>
    </VehicleTypesForMakeIds>
  </Results>
</Response>`;

describe('transformer', () => {
  describe('parseXml', () => {
    it('rejects empty payloads', () => {
      expect(() => parseXml('')).toThrow(XmlParseError);
    });

    it('rejects malformed XML that cannot be interpreted as an object tree', () => {
      expect(() => parseXml('not-xml-at-all <<<')).toThrow(XmlParseError);
    });
  });

  describe('transformMakesXml', () => {
    it('converts makes XML into the expected JSON shape', () => {
      expect(transformMakesXml(makesXml)).toEqual([
        { makeId: 440, makeName: 'ASTON MARTIN' },
        { makeId: 441, makeName: 'TESLA' },
      ]);
    });

    it('returns an empty array when no makes are present', () => {
      const emptyXml = `<?xml version="1.0"?>
        <Response><Results></Results></Response>`;
      expect(transformMakesXml(emptyXml)).toEqual([]);
    });

    it('throws TransformationError for invalid make ids', () => {
      const invalidXml = `<?xml version="1.0"?>
        <Response>
          <Results>
            <AllVehicleMakes>
              <Make_ID>not-a-number</Make_ID>
              <Make_Name>BAD</Make_Name>
            </AllVehicleMakes>
          </Results>
        </Response>`;

      expect(() => transformMakesXml(invalidXml)).toThrow(TransformationError);
    });
  });

  describe('transformVehicleTypesXml', () => {
    it('converts vehicle types XML into the expected JSON shape', () => {
      expect(transformVehicleTypesXml(vehicleTypesXml)).toEqual([
        { typeId: 2, typeName: 'Passenger Car' },
        {
          typeId: 7,
          typeName: 'Multipurpose Passenger Vehicle (MPV)',
        },
      ]);
    });

    it('handles a single vehicle type node', () => {
      const singleXml = `<?xml version="1.0"?>
        <Response>
          <Results>
            <VehicleTypesForMakeIds>
              <VehicleTypeId>2</VehicleTypeId>
              <VehicleTypeName>Passenger Car</VehicleTypeName>
            </VehicleTypesForMakeIds>
          </Results>
        </Response>`;

      expect(transformVehicleTypesXml(singleXml)).toEqual([
        { typeId: 2, typeName: 'Passenger Car' },
      ]);
    });
  });
});
