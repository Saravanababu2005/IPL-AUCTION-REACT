// Simple localStorage-based auth — replace with real auth (Firebase, JWT, etc.)

export function getAuth() {
  try {
    const p = JSON.parse(localStorage.getItem('ipl_profile') || 'null');
    return p?.name ? p : null;
  } catch { return null; }
}

export function setAuth(userInfo) {
  try {
    const existing = JSON.parse(localStorage.getItem('ipl_profile') || '{}');
    localStorage.setItem('ipl_profile', JSON.stringify({ ...existing, ...userInfo }));
  } catch {}
}

export function clearAuth() {
  localStorage.removeItem('ipl_profile');
  localStorage.removeItem('ipl_fav_team');
}

export function isAuthenticated() {
  return !!getAuth();
}
