import { afterEach, beforeEach, describe, expect, mock, test } from 'bun:test';

import { downloadJsonFile } from '../downloadJsonFile';

const MOCK_BLOB_URL = 'blob:mock-url';

describe('downloadJsonFile', () => {
  let originalClick: typeof HTMLAnchorElement.prototype.click;
  let originalCreateObjectURL: typeof URL.createObjectURL;
  let originalRevokeObjectURL: typeof URL.revokeObjectURL;
  let createObjectURLMock: ReturnType<
    typeof mock<(source: Blob | MediaSource) => string>
  >;
  let revokeObjectURLMock: ReturnType<typeof mock<(url: string) => void>>;
  let clickCallCount: number;
  let clickedHref: string;
  let clickedDownload: string;
  let wasConnectedAtClickTime: boolean;

  beforeEach(() => {
    clickCallCount = 0;
    clickedHref = '';
    clickedDownload = '';
    wasConnectedAtClickTime = false;

    originalCreateObjectURL = URL.createObjectURL;
    createObjectURLMock = mock(() => MOCK_BLOB_URL);
    URL.createObjectURL = createObjectURLMock;

    originalRevokeObjectURL = URL.revokeObjectURL;
    revokeObjectURLMock = mock(() => {});
    URL.revokeObjectURL = revokeObjectURLMock;

    originalClick = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function (
      this: HTMLAnchorElement,
    ): void {
      clickCallCount += 1;
      clickedHref = this.href;
      clickedDownload = this.download;
      wasConnectedAtClickTime = this.isConnected;
    };
  });

  afterEach(() => {
    URL.createObjectURL = originalCreateObjectURL;
    URL.revokeObjectURL = originalRevokeObjectURL;
    HTMLAnchorElement.prototype.click = originalClick;
  });

  test('creates a JSON blob URL, wires the anchor for download, clicks it once, then revokes the URL', async () => {
    downloadJsonFile({ label: 'left-pad' }, 'widgets.json');

    expect(createObjectURLMock).toHaveBeenCalledTimes(1);

    const [source] = createObjectURLMock.mock.calls[0];

    if (!(source instanceof Blob)) {
      throw new Error('expected a Blob to be passed to URL.createObjectURL');
    }

    expect(source.type).toBe('application/json');
    expect(await source.text()).toBe(
      JSON.stringify({ label: 'left-pad' }, null, 2),
    );

    expect(clickCallCount).toBe(1);
    expect(clickedHref).toBe(MOCK_BLOB_URL);
    expect(clickedDownload).toBe('widgets.json');
    expect(wasConnectedAtClickTime).toBe(true);
    expect(document.querySelector('a')).toBeNull();
    expect(revokeObjectURLMock).toHaveBeenCalledWith(MOCK_BLOB_URL);
  });
});
