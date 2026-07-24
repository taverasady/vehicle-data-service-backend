import { XMLParser } from 'fast-xml-parser';
import {
  TransformationError,
  XmlParseError,
} from '../common/errors/domain.errors';
import { MakeDto, VehicleTypeDto } from './types';

type XmlRecord = Record<string, unknown>;

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '',
  trimValues: true,
  parseTagValue: true,
  isArray: (name) =>
    ['AllVehicleMakes', 'VehicleTypesForMakeIds'].includes(name),
});

function asArray<T>(value: T | T[] | undefined | null): T[] {
  if (value === undefined || value === null) {
    return [];
  }
  return Array.isArray(value) ? value : [value];
}

function toNumber(value: unknown, field: string): number {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed)) {
    throw new TransformationError(
      `Invalid numeric value for ${field}: ${String(value)}`,
    );
  }
  return parsed;
}

function toStringValue(value: unknown, field: string): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (typeof value === 'number' || typeof value === 'boolean') {
    return String(value);
  }
  throw new TransformationError(
    `Invalid string value for ${field}: ${String(value)}`,
  );
}

function extractResults(parsed: XmlRecord): XmlRecord {
  const response =
    (parsed.Response as XmlRecord | undefined) ??
    (parsed.response as XmlRecord | undefined) ??
    parsed;

  const results = response.Results ?? response.results;

  // Empty <Results></Results> often parses as an empty string.
  if (results === '' || results === undefined || results === null) {
    return {};
  }

  if (typeof results !== 'object' || Array.isArray(results)) {
    throw new TransformationError('XML response is missing Results node');
  }

  return results as XmlRecord;
}

export function parseXml(xml: string): XmlRecord {
  if (!xml || !xml.trim()) {
    throw new XmlParseError('Empty XML payload');
  }

  try {
    const parsed = parser.parse(xml) as XmlRecord;
    if (!parsed || typeof parsed !== 'object') {
      throw new XmlParseError('Parsed XML is not an object');
    }
    return parsed;
  } catch (error) {
    if (
      error instanceof XmlParseError ||
      error instanceof TransformationError
    ) {
      throw error;
    }
    throw new XmlParseError('Failed to parse XML payload', error);
  }
}

export function transformMakesXml(xml: string): MakeDto[] {
  try {
    const parsed = parseXml(xml);
    const results = extractResults(parsed);
    const rows = asArray(
      (results.AllVehicleMakes as XmlRecord[] | XmlRecord | undefined) ??
        (results.Make as XmlRecord[] | XmlRecord | undefined),
    );

    return rows.map((row) => ({
      makeId: toNumber(row.Make_ID ?? row.make_ID ?? row.MakeId, 'makeId'),
      makeName: toStringValue(
        row.Make_Name ?? row.make_Name ?? row.MakeName,
        'makeName',
      ),
    }));
  } catch (error) {
    if (
      error instanceof XmlParseError ||
      error instanceof TransformationError
    ) {
      throw error;
    }
    throw new TransformationError('Failed to transform makes XML', error);
  }
}

export function transformVehicleTypesXml(xml: string): VehicleTypeDto[] {
  try {
    const parsed = parseXml(xml);
    const results = extractResults(parsed);
    const rows = asArray(
      (results.VehicleTypesForMakeIds as XmlRecord[] | XmlRecord | undefined) ??
        (results.VehicleType as XmlRecord[] | XmlRecord | undefined),
    );

    return rows.map((row) => ({
      typeId: toNumber(
        row.VehicleTypeId ?? row.VehicleTypeID ?? row.typeId,
        'typeId',
      ),
      typeName: toStringValue(
        row.VehicleTypeName ?? row.vehicleTypeName ?? row.typeName,
        'typeName',
      ),
    }));
  } catch (error) {
    if (
      error instanceof XmlParseError ||
      error instanceof TransformationError
    ) {
      throw error;
    }
    throw new TransformationError(
      'Failed to transform vehicle types XML',
      error,
    );
  }
}
