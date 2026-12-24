export const pushAvailable = false;
export async function pushAllowed() { return false; }
export async function enablePush(_ask = true) { return false; }
export async function disablePush() { /* no token on web */ }
export function onPushOpened(_go: () => void) { return () => undefined; }
