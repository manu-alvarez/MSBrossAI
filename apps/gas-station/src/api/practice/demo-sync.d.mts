export function mountDemoSync(options:{getData:()=>unknown;hasLocalData:()=>boolean;applyData:(d:unknown)=>void;target:HTMLElement}):{changed():void;pauseAfterImport():void;dispose():void};
