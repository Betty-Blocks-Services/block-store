(i18n, locale) => {
  if (!i18n || typeof i18n.changeLanguage !== 'function') {
    console.warn('i18n cannot change language');
    return;
  }

  const requested = typeof locale === 'string' ? locale.trim() : '';

  if (!requested) {
    return;
  }

  const supported = i18n.options?.supportedLngs ?? [];

  if (supported.length && !supported.includes(requested)) {
    console.error(
      `SetLanguageInteraction locale "${requested}" is not one of the supported languages: ${supported.join(', ')};`,
    );
    return;
  }
  i18n.changeLanguage(requested);
}