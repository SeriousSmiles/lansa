export const site = 'https://lansa.online';
export const sessionKey = 'sb-hrmklkcdxkeyttboosgr-auth-token';

export function firstParty(url: string) {
  try {
    const u = new URL(url);
    return u.origin === site && !u.username && !u.password;
  } catch {
    return false;
  }
}

export function workflowURL(path: string) {
  if (!path.startsWith('/') || path.startsWith('//') || path.includes('\\'))
    throw new Error('Invalid LANSA page.');
  const url = new URL(path, site).href;
  if (!firstParty(url)) throw new Error('Invalid LANSA page.');
  return url;
}

export interface WorkflowRequest {
  title: string;
  path: string;
  demo?: boolean;
  postJob?: boolean;
  onReturn?: () => void;
}
