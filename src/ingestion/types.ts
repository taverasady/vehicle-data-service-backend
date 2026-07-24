export type MakeDto = {
  makeId: number;
  makeName: string;
};

export type VehicleTypeDto = {
  typeId: number;
  typeName: string;
};

export type MakeWithTypesDto = {
  makeId: number;
  makeName: string;
  vehicleTypes: VehicleTypeDto[];
};
