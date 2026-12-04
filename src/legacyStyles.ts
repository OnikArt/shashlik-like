let loaded:Promise<unknown>|undefined;
export const loadLegacyStyles=()=>loaded ||= import('./legacy.css');
