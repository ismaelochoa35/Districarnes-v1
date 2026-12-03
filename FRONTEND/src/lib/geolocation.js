export function getCurrentCoordinates() {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) {
      reject(new Error('Este navegador no permite consultar la ubicación.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      position => resolve({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude
      }),
      error => {
        const messages = {
          1: 'No se concedió permiso para usar la ubicación.',
          2: 'No pudimos determinar tu ubicación.',
          3: 'La consulta de ubicación tardó demasiado.'
        };
        reject(new Error(messages[error.code] || 'No pudimos obtener tu ubicación.'));
      },
      { enableHighAccuracy: false, timeout: 10000 }
    );
  });
}
