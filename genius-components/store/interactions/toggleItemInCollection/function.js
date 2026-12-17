(setCollection, item) => {
  if (item === null || item === undefined) {
    return;
  }
  setCollection((current) => {
    const list = Array.isArray(current) ? current : [];
    const index = list.findIndex((entry) => String(entry) === String(item));

    return index === -1
      ? [...list, item]
      : [...list.slice(0, index), ...list.slice(index + 1)];
  });
};
