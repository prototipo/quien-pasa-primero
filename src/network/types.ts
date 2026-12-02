import type { Control, Turn, Kind } from '../domain/types';

/** Coordinates in diagram units, not metres. Lanes and movements are directed edges. */
export type Point = readonly [number, number];
export interface RoadNode { id: string; point: Point }
export interface RoadLane {
    id: string;
    road: string;
    from: string;
    to: string;
    points: Point[];
    control: Control;
}
export interface Movement {
    id: string;
    fromLane: string;
    toLane: string;
    turn: Turn;
    points: Point[];
}
export interface RoadNetwork {
    schemaVersion: 1;
    nodes: RoadNode[];
    lanes: RoadLane[];
    movements: Movement[];
}
export interface NetworkParticipant { id: string; kind: Kind; movementId: string }
export interface NetworkScene { network: RoadNetwork; participants: NetworkParticipant[] }
export type MovementConflict = 'shared-entry' | 'shared-exit' | 'geometry' | 'none';
