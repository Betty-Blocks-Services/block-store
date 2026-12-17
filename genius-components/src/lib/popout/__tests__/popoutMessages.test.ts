import { describe, expect, test } from 'bun:test';

import {
  buildPopoutChannelName,
  POPOUT_CHANNEL_PREFIX,
} from '../popoutMessages';

describe('buildPopoutChannelName', () => {
  test('prefixes the host id with the shared channel prefix', () => {
    expect(buildPopoutChannelName('abc123')).toBe(
      `${POPOUT_CHANNEL_PREFIX}-abc123`,
    );
  });

  test('produces distinct names for distinct host ids', () => {
    expect(buildPopoutChannelName('host-a')).not.toBe(
      buildPopoutChannelName('host-b'),
    );
  });

  test('handles an empty host id', () => {
    expect(buildPopoutChannelName('')).toBe(`${POPOUT_CHANNEL_PREFIX}-`);
  });

  test('does not alter the host id content', () => {
    expect(buildPopoutChannelName('with-dashes-123')).toBe(
      `${POPOUT_CHANNEL_PREFIX}-with-dashes-123`,
    );
  });
});
