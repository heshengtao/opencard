import { CONTENT_EN } from '../i18n/contentEn';
import { registerContentPack } from '../i18n';

// The app loads the English content pack lazily at runtime; tests exercise the
// synchronous localize* helpers directly, so register the pack up front.
registerContentPack('en', CONTENT_EN);
