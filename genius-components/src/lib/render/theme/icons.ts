type MuiIconsModule = Record<string, unknown>;

let loadedIcons: MuiIconsModule | null = null;
let pendingLoad: Promise<MuiIconsModule> | null = null;

export const loadIcons = (): Promise<MuiIconsModule> => {
  if (loadedIcons) {
    return Promise.resolve(loadedIcons);
  }

  if (!pendingLoad) {
    pendingLoad = import('@mui/icons-material').then((module) => {
      loadedIcons = module;
      return loadedIcons;
    });
  }

  return pendingLoad;
};

export const getLoadedIcons = (): MuiIconsModule | null => loadedIcons;
