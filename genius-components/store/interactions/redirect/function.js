(navigation) => {
  const { linkType, pageUrl, url, openInNewTab } = navigation;
  const target = linkType === 'EXTERNAL' ? url : pageUrl;
  if (!target) {
    return;
  }
  const scheme = String(target).trim().toLowerCase();
  if (scheme.startsWith('javascript:') || scheme.startsWith('data:')) {
    return;
  }
  if (openInNewTab) {
    window.open(target, '_blank', 'noopener,noreferrer');
    return;
  }
  if (linkType === 'EXTERNAL') {
    window.location.assign(target);
    return;
  }
  history.push(target);
};
