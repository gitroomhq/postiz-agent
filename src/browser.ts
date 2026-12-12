import { execFile } from 'child_process';

// The characters a verification URL needs. No query, quotes or shell syntax.
const URL_CHARACTERS = /^[A-Za-z0-9._~:/[\]%-]+$/;

/**
 * The URL to open for the verification_uri the auth server sent, or null if it
 * is not an https URL (http only for localhost and 127.0.0.1).
 */
export function verificationUrl(verificationUri: unknown, userCode: string): URL | null {
  if (typeof verificationUri !== 'string' || !URL_CHARACTERS.test(verificationUri)) {
    return null;
  }

  let url: URL;
  try {
    url = new URL(verificationUri);
  } catch {
    return null;
  }

  const local = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
  if (url.protocol !== 'https:' && !(url.protocol === 'http:' && local)) {
    return null;
  }

  url.searchParams.set('code', userCode);
  return url;
}

// execFile starts the program directly, so no shell reads the URL.
export function openBrowser(url: URL, platform = process.platform, launch = execFile): void {
  if (platform === 'darwin') {
    launch('open', [url.href]);
  } else if (platform === 'win32') {
    launch('rundll32', ['url.dll,FileProtocolHandler', url.href]);
  } else {
    launch('xdg-open', [url.href]);
  }
}
