import { CONTENT_EN } from '../i18n/contentEn';
import { UI_EN } from '../i18n/uiEn';
import { registerContentPack, registerUiPack } from '../i18n';
// Register the content-aware localizers (card/event/enemy database lookups).
import '../i18n/content';

// The app loads the English locale bundle lazily at runtime; tests exercise the
// synchronous localize* / getUIMessages helpers directly, so register up front.
registerContentPack('en', CONTENT_EN);
registerUiPack('en', UI_EN);
