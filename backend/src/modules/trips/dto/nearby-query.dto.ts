import { CoordinatesDto } from '../../../common/dto/coordinates.dto';

/** Where the passenger is, sent as `?latitude=...&longitude=...`. */
export class NearbyQueryDto extends CoordinatesDto {}