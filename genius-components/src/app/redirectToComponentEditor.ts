import { redirect } from 'react-router';

export const redirectToComponentEditor = (): Response => {
  const rawHash = window.location.hash.replace(/^#/, '');

  if (!rawHash) return redirect('/component-editor');

  try {
    const name = decodeURIComponent(rawHash);

    return redirect(`/component-editor/${encodeURIComponent(name)}`);
  } catch {
    return redirect('/component-editor');
  }
};
