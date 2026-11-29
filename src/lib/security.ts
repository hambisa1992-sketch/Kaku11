import crypto from 'node:crypto';
import net from 'node:net';

const blockedIPv4Addresses = new net.BlockList();
const blockedIPv6Addresses = new net.BlockList();
const blockedIPv4Subnets: Array<[string, number]> = [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8],
  ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24],
  ['192.0.2.0', 24], ['192.88.99.0', 24], ['192.168.0.0', 16],
  ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24],
  ['224.0.0.0', 4], ['240.0.0.0', 4],
];
const blockedIPv6Subnets: Array<[string, number]> = [
  ['::', 128], ['::1', 128], ['::ffff:0:0', 96], ['64:ff9b:1::', 48],
  ['100::', 64], ['2001:db8::', 32], ['2002::', 16], ['fc00::', 7],
  ['fe80::', 10], ['ff00::', 8],
];
for (const [address, prefix] of blockedIPv4Subnets) blockedIPv4Addresses.addSubnet(address, prefix, 'ipv4');
for (const [address, prefix] of blockedIPv6Subnets) blockedIPv6Addresses.addSubnet(address, prefix, 'ipv6');

function isBlockedIpAddress(address: string): boolean {
  const normalized = (address.startsWith('[') && address.endsWith(']') ? address.slice(1, -1) : address).split('%')[0].toLowerCase();
  const family = net.isIP(normalized);
  if (family === 4) return blockedIPv4Addresses.check(normalized, 'ipv4');
  if (family !== 6) return false;
  const mapped = normalized.match(/^::ffff:(\d{1,3}(?:\.\d{1,3}){3})$/i);
  if (mapped) return isBlockedIpAddress(mapped[1]);
  return blockedIPv6Addresses.check(normalized, 'ipv6');
}

export function isPublicIpAddress(address: string): boolean {
  const normalized = (address.startsWith('[') && address.endsWith(']') ? address.slice(1, -1) : address).split('%')[0].toLowerCase();
  return net.isIP(normalized) !== 0 && !isBlockedIpAddress(normalized);
}

export function sha256(input: string): string {
  return crypto.createHash('sha256').update(input).digest('hex');
}

/**
 * Syntactic SSRF guard for user-configured source URLs.
 * DNS resolution and redirect policy must also be enforced by the outbound
 * HTTP client/network egress layer; hostname validation alone cannot prevent DNS rebinding.
 */
export function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    if (typeof rawUrl !== 'string' || rawUrl.length === 0 || rawUrl.length > 2048) return false;
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return false;
    if (parsed.username || parsed.password) return false;
    const hostname = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '').replace(/\.$/, '');
    if (!hostname || hostname === 'localhost' || hostname.endsWith('.localhost')) return false;
    if (hostname.endsWith('.local') || hostname.endsWith('.internal') ||
        hostname.endsWith('.home.arpa') || hostname.endsWith('.test')) return false;
    return !isBlockedIpAddress(hostname);
  } catch {
    return false;
  }
}

/** Resolve an HTTP redirect only when its destination passes the same URL policy. */
export function getSafeRedirectUrl(currentUrl: string, location: string | null): string | null {
  if (!location) return null;
  try {
    const target = new URL(location, currentUrl).toString();
    return isSafeHttpUrl(target) ? target : null;
  } catch {
    return null;
  }
}

export function sanitizeUntrustedText(text: string, maxLength = 2000): string {
  return text
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/<\/?(script|style|iframe|object|embed)[^>]*>/gi, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

export function slugify(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80);
}
