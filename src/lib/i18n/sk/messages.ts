import type { messages as en } from '../en/messages';
import type { Shape } from '../shape';

export const messages = {
	toast: {
		syncError: 'Chyba synchronizácie',
		timerElsewhere: 'Stopky už bežia na druhom telefóne',
		viewOnly: 'Len na pozeranie: zapisovať môžu rodičia a opatrovatelia',
		savedOn: (when: string) => `Uložené: ${when}`,
		changeSaved: 'Zmena uložená',
		changeSavedOn: (when: string) => `Zmena uložená: ${when}`,
		sleepStarted: 'Spánok spustený',
		sleepStartedFeedSaved: 'Spánok spustený, kŕmenie uložené',
		sleepStartedTummySaved: 'Spánok spustený, pasenie koníkov uložené',
		sleepSaved: 'Spánok uložený',
		finishFeedFirst: 'Najprv ukonči kŕmenie',
		tummyStarted: 'Pasenie koníkov spustené',
		tummySaved: 'Pasenie koníkov uložené',
		feedStarted: 'Kŕmenie spustené',
		feedStartedTummySaved: 'Kŕmenie spustené, pasenie koníkov uložené',
		sleepSavedFeedRunning: 'Spánok uložený, kŕmenie beží',
		feedSaved: 'Kŕmenie uložené',
		parentsOnly: 'Nastavenia môžu meniť len rodičia',
		settingsFailed: 'Nastavenia sa nepodarilo uložiť',
		entryFailed: 'Záznam sa nepodarilo uložiť'
	},
	session: {
		me: 'Ja',
		notAllowed: 'Táto kópia Drimo už svoju rodinu má. Popros rodiča o pozvánku.',
		loadFailed: 'Nepodarilo sa načítať účet. Skontroluj pripojenie.',
		notConfigured:
			'Firebase nie je nastavený: vyplň .env podľa docs/self-hosting.md. Ukážkové dáta fungujú aj bez neho.',
		unauthorizedDomain: (host: string) =>
			`Adresa ${host} nie je povolená vo Firebase (Authentication → Settings → Authorized domains).`,
		popupBlocked:
			'Prehliadač zablokoval okno prihlásenia. Povoľ vyskakovacie okná pre túto stránku a skús znova.',
		offline: 'Na prihlásenie treba internet. Skontroluj pripojenie a skús znova.',
		googleOff: 'Prihlásenie cez Google nie je vo Firebase zapnuté.',
		signInFailed: (code: string) => `Prihlásenie sa nepodarilo (${code}).`,
		loadFirst: 'Najprv treba načítať účet. Skontroluj pripojenie a skús znova.',
		createFailed: 'Priestor sa nepodarilo vytvoriť.',
		inviteInvalid: 'Pozvánka už bola použitá alebo vypršala. Popros rodiča o novú.',
		removed: 'Do tejto rodiny už nemáš prístup. Popros rodiča o novú pozvánku.'
	}
} satisfies Shape<typeof en>;
