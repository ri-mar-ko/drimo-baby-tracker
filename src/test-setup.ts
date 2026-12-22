// Tests run in Slovak, the language the suite was written in, whatever the
// machine's own language is. A test of English text switches for itself:
//   beforeAll(() => setLang('en', 'en-US'));
//   afterAll(() => setLang('sk'));
import { setLang } from './lib/i18n';

setLang('sk');
