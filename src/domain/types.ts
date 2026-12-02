/** Serialized v0.1–v0.4 model. Directions and lane indices are checked at runtime. */
export type Turn = 'straight' | 'right' | 'left';
export type Sign = 'none' | 'stop' | 'yield' | 'priority';
export type Light = 'none' | 'off' | 'green' | 'red' | 'amber' | 'flash' | 'redRight';
export type Kind = 'car' | 'bike' | 'ambulance' | 'urgent' | 'ped' | 'cycle' | 'pedTurn' | 'moto' | 'tram' | 'group' | 'truck';
export type Agent = 'none' | 'ns' | 'ew' | 'all';
export interface Participant {
    id: string;
    dir: number;
    turn: Turn;
    kind?: Kind;
    lane?: number;
}
export interface Control {
    sign: Sign;
    light: Light;
    unpaved?: boolean;
}
export interface Extension {
    type: string;
    variant: string;
    d: number;
    seconds: number;
    stage: number;
}
export interface Scenario {
    title: string;
    description: string;
    missing: number | null;
    cars: Participant[];
    controls: Control[];
    agent?: Agent;
    skew?: boolean;
    round?: number;
    roundMode?: 'entry' | 'change' | 'multi';
    lanes?: number;
    phasePlan?: boolean;
    blockedExits?: number[];
    extension?: Extension;
}
export interface ScenarioOptions {
    title?: string;
    description?: string;
    missing?: number | null;
    cars?: [
        number,
        Turn?,
        Kind?
    ][];
    signs?: Record<number, Sign>;
    lights?: Record<number, Light>;
    unpaved?: number[];
    agent?: Agent;
    skew?: boolean;
    round?: number;
    roundMode?: Scenario['roundMode'];
}
export interface Precedence {
    from: string;
    to: string;
    why: string;
    ref: string;
}
export interface Unresolved {
    a: string;
    b: string;
    why: string;
}
export interface Blocked {
    id: string;
    why: string;
}
export interface Resolution {
    error?: never;
    status: 'solved' | 'cycle' | 'uncertain';
    allowed: string[];
    blocked: Blocked[];
    edges: Precedence[];
    unknown: Unresolved[];
    stops: string[];
    orders: string[][];
}
export type Result = Resolution | {
    error: string;
    status?: never;
};
export interface Route {
    start: number[];
    end: number[];
    path: string;
    angle: number;
    samples?: number[][];
}
