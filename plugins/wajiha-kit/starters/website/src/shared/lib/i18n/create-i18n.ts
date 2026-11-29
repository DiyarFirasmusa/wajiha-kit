import { createInstance, type i18n as I18n, type TFunction } from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LOCALE, LOCALES, type Locale } from './languages';
import { addPageText, loadedPageText } from './page-text';
import { resources } from './resources';

/**
 * A fresh i18next instance. getRouter() makes one per request, so two visitors can never share
 * a language: a module-level instance that switches language per request is a race.
 */
export function createI18n(locale: Locale = DEFAULT_LOCALE): I18n {
  const instance = createInstance();
  void instance.use(initReactI18next).init({
    // A copy: adding a page bundle to this instance must not change the shared object.
    resources: structuredClone(resources),
    lng: locale,
    fallbackLng: false,
    supportedLngs: [...LOCALES],
    defaultNS: 'translation',
    interpolation: { escapeValue: false },
    initAsync: false,
  });
  for (const entry of loadedPageText()) {
    addPageText(instance, entry);
  }
  return instance;
}

let fixedInstance: I18n | undefined;
let fixedSynced = 0;

/** Gives the getFixedT instance every page bundle loaded since it was made (tests, hydration, other routes). */
function syncFixed(instance: I18n): void {
  const entries = loadedPageText();
  if (entries.length !== fixedSynced) {
    for (const entry of entries) {
      addPageText(instance, entry);
    }
    fixedSynced = entries.length;
  }
}

/**
 * A translator bound to one language, for code that runs outside React (route head()).
 * getFixedT never changes the shared instance's language, so this is safe across requests.
 */
export function getFixedT(locale: Locale): TFunction {
  fixedInstance ??= createI18n();
  syncFixed(fixedInstance);
  return fixedInstance.getFixedT(locale);
}
