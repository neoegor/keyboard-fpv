export enum SceneType {
    MENU,
    FLIGHT,
}

export enum RequestType {
    SWITCH,
}

export type SceneRequest = { type: RequestType.SWITCH; target: SceneType } | null;
