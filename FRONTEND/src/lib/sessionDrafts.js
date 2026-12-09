const SESSION_DRAFT_PREFIX = 'districarnes:session-draft:';

export function readSessionDraft(key, fallback) {
  try {
    const savedValue = window.sessionStorage.getItem(`${SESSION_DRAFT_PREFIX}${key}`);
    return savedValue === null ? fallback : JSON.parse(savedValue);
  } catch (error) {
    console.warn(`No se pudo recuperar el borrador "${key}".`, error);
    return fallback;
  }
}

export function writeSessionDraft(key, value) {
  try {
    window.sessionStorage.setItem(
      `${SESSION_DRAFT_PREFIX}${key}`,
      JSON.stringify(value)
    );
  } catch (error) {
    console.warn(`No se pudo guardar el borrador "${key}".`, error);
  }
}

export function clearSessionDraft(key) {
  try {
    window.sessionStorage.removeItem(`${SESSION_DRAFT_PREFIX}${key}`);
  } catch (error) {
    console.warn(`No se pudo borrar el borrador "${key}".`, error);
  }
}
