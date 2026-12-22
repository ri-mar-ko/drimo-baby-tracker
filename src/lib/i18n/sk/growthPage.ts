import type { growthPage as en } from '../en/growthPage';
import type { Shape } from '../shape';
import type { Sex } from '../../types';

export const growthPage = {
	backHome: 'Späť domov',
	empty: {
		title: 'Zatiaľ žiadne meranie',
		text: (percentiles: boolean) =>
			`Pridaj váhu, prípadne dĺžku a obvod hlavy z pôrodnice alebo z poslednej kontroly. Krivka${percentiles ? ' s percentilmi WHO' : ''} sa ukáže po prvom meraní.`,
		birthWeight: 'Pôrodná váha v profile:'
	},
	birthWeight: 'pôrodná váha',
	notMeasured: (measure: string) => `${measure}: zatiaľ nemerané`,
	percentile: (text: string) => `${text} WHO`,
	whatPercentile: 'Čo znamená percentil',
	chartLabel: (measure: string) => `${measure} v čase`,
	curveNote:
		'Dôležitý je smer krivky, nie jedno meranie ani presný percentil. Dieťa, ktoré si drží svoju krivku, rastie dobre; merať stačí pri kontrolách.',
	addSex: {
		before: 'Pre percentily doplň',
		link: 'pohlavie v profile',
		after: '.'
	},
	bands: (sex: Sex) =>
		`Sivé pásy: percentily WHO pre ${sex === 'm' ? 'chlapcov' : 'dievčatá'}, 3.–97. a 15.–85., čiarkovane 50.`,
	add: 'Pridať meranie',
	all: 'Všetky merania',
	footnote: {
		firstDays:
			'Bábätká v prvých dňoch bežne schudnú do 7–10 % a pôrodnú váhu dobehnú do 2 týždňov.',
		gain: 'V prvých troch mesiacoch potom pribúdajú ~150–200 g za týždeň, neskôr pomalšie.',
		pediatrician: 'Rast hodnotí pediater podľa celej krivky.'
	}
} satisfies Shape<typeof en>;
