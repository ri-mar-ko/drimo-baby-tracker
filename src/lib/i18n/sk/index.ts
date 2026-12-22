// Slovak. Each namespace file checks itself against the English one.
import type { en } from '../en/index';
import type { Shape } from '../shape';
import { ageGuide } from './ageGuide';
import { alerts } from './alerts';
import { babyProfile } from './babyProfile';
import { charts } from './charts';
import { common } from './common';
import { dayDetail } from './dayDetail';
import { demo } from './demo';
import { diaper } from './diaper';
import { entryTable } from './entryTable';
import { events } from './events';
import { family } from './family';
import { feed } from './feed';
import { feedSettings } from './feedSettings';
import { focusStats } from './focusStats';
import { format } from './format';
import { growthDetail } from './growthDetail';
import { growthPage } from './growthPage';
import { help } from './help';
import { home } from './home';
import { journal } from './journal';
import { language } from './language';
import { live } from './live';
import { messages } from './messages';
import { notifications } from './notifications';
import { onboarding } from './onboarding';
import { overview } from './overview';
import { pages } from './pages';
import { periodDetail } from './periodDetail';
import { periods } from './periods';
import { reminders } from './reminders';
import { report } from './report';
import { reportView } from './reportView';
import { roles } from './roles';
import { settings } from './settings';
import { sheets } from './sheets';
import { shell } from './shell';
import { sleep } from './sleep';
import { stages } from './stages';
import { tables } from './tables';
import { tabs } from './tabs';
import { types } from './types';
import { ui } from './ui';
import { widgets } from './widgets';

/** The language's own name, for the language switch. */
export const name = 'Slovenčina';

export const sk: Shape<typeof en> = {
	ageGuide,
	alerts,
	babyProfile,
	charts,
	common,
	dayDetail,
	demo,
	diaper,
	entryTable,
	events,
	family,
	feed,
	feedSettings,
	focusStats,
	format,
	growthDetail,
	growthPage,
	help,
	home,
	journal,
	language,
	live,
	messages,
	notifications,
	onboarding,
	overview,
	pages,
	periodDetail,
	periods,
	reminders,
	report,
	reportView,
	roles,
	settings,
	sheets,
	shell,
	sleep,
	stages,
	tables,
	tabs,
	types,
	ui,
	widgets
};
