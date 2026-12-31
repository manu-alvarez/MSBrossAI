export const practiceApi:Record<string,(...args:any[])=>Promise<any>>;
export function loadPractice():void;
export function practiceData():unknown;
export function restorePractice(data:unknown):void;
export function connectPracticeSync(controller:{changed():void;pauseAfterImport?():void}|null):void;
export function practiceNotice():string;

export function hasLocalPracticeData(): boolean;
