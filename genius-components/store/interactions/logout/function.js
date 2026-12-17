() => {
  localStorage.removeItem('TOKEN');
  localStorage.removeItem('REFRESH_TOKEN');
  const d = new Date(0);
  document.cookie = `betty_jwt=none; expires=${d.toUTCString()}; SameSite=Lax; path=/`;
};
