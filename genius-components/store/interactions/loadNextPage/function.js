(setPagination, metadata) => {
  if (metadata?.hasNextPage) {
    setPagination((prev) => ({ ...prev, skip: prev.skip + prev.take }));
  }
};
