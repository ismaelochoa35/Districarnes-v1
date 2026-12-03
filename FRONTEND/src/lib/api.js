const API_BASE_URL = (() => {
  const apiUrl = new URL(
    import.meta.env.VITE_API_URL || 'http://localhost:8000',
    window.location.origin
  );
  if (apiUrl.hostname === 'localhost' || apiUrl.hostname === '127.0.0.1') {
    apiUrl.hostname = window.location.hostname;
  }
  return apiUrl.toString().replace(/\/$/, '');
})();

export function resolveApiResource(path) {
  if (/^https?:\/\//i.test(path || '')) return path;
  if (path?.startsWith('/') && !path.startsWith('//')) {
    return `${API_BASE_URL}${path}`;
  }
  return '';
}

export async function requestJson(path, options = {}) {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    credentials: 'include',
    ...options
  });
  if (response.status === 204) return null;

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error('El servidor devolvió una respuesta inválida.');
  }

  if (!response.ok) {
    const error = new Error(data.detail || 'No se pudo completar la solicitud.');
    error.status = response.status;
    throw error;
  }

  return data;
}
