/** Native apps schedule their own reminders with the OS, so they never subscribe to Web Push. See push.web.ts. */
export type PushState = 'on' | 'off' | 'needsInstall' | 'needsSignIn' | 'blocked' | 'unsupported';

export async function pushState(): Promise<PushState> {
  return 'unsupported';
}
export async function enablePush(): Promise<PushState> {
  return 'unsupported';
}
export async function disablePush(): Promise<void> {}
export async function refreshPush(): Promise<void> {}
export async function sendTestPush(_title: string, _body: string): Promise<void> {}
