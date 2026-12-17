(accessToken, refreshToken) => {
  if (accessToken != null) {
    localStorage.setItem('TOKEN', accessToken);
  }
  if (refreshToken != null) {
    localStorage.setItem('REFRESH_TOKEN', refreshToken);
  }
  const d = new Date(0);
  document.cookie = `betty_jwt=none; expires=${d.toUTCString()}; SameSite=Lax; path=/`;
};
