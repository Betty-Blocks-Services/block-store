(setPagination, metadata) => {
  if (metadata?.hasPreviousPage) {
    setPagination((prev) => ({
      ...prev,
      skip: Math.max(0, prev.skip - prev.take),
    }));
  }
};
