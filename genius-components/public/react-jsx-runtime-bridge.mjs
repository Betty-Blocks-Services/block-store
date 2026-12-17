const R = window.React;
export const Fragment = R.Fragment;

function jsxImpl(type, props, key) {
  if (key !== undefined) {
    return R.createElement(type, { ...props, key });
  }
  return R.createElement(type, props);
}

export const jsx = jsxImpl;
export const jsxs = jsxImpl;
export const jsxDEV = jsxImpl;
