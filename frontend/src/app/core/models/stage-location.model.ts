export interface Coordinates {
  latitude: number;
  longitude: number;
}

export interface StageLocation extends Coordinates {
  id: number;
  name: string;
}

export type SaveStageLocationRequest = Omit<StageLocation, 'id'>;