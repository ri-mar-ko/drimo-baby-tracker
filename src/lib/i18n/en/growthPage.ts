// The Growth Overview page: the chosen measure with its curve, the empty state,
// the notes under the chart and the list. The story and the tiles are in growthDetail.
import type { Sex } from '../../types';

export const growthPage = {
	backHome: 'Back to Home',
	empty: {
		title: 'No measurements yet',
		/** `percentiles`: the baby's sex is in the profile, so the curve has WHO percentiles. */
		text: (percentiles: boolean) =>
			`Add the weight, and the length and head circumference if you have them, from the hospital or the last checkup. The curve${percentiles ? ' with WHO percentiles' : ''} shows after the first measurement.`,
		/** Followed by the weight in bold. */
		birthWeight: 'Birth weight in profile:'
	},
	/** After the date of the birth weight point. */
	birthWeight: 'birth weight',
	notMeasured: (measure: string) => `${measure}: not measured yet`,
	/** The hero's percentile ("≈ 42nd percentile"), with where it comes from. */
	percentile: (text: string) => `${text} (WHO)`,
	whatPercentile: 'What the percentile means',
	chartLabel: (measure: string) => `${measure} over time`,
	curveNote:
		'What matters is the direction of the curve, not one measurement or the exact percentile. A child who keeps to their own curve is growing well; measuring at checkups is enough.',
	/** "For percentiles, add the [sex in the profile]." */
	addSex: {
		before: 'For percentiles, add the',
		link: 'sex in the profile',
		after: '.'
	},
	bands: (sex: Sex) =>
		`Gray bands: WHO percentiles for ${sex === 'm' ? 'boys' : 'girls'}, 3rd–97th and 15th–85th, dashed 50th.`,
	add: 'Add measurement',
	all: 'All measurements',
	footnote: {
		firstDays:
			'In the first days babies commonly lose up to 7–10% and are back to birth weight within 2 weeks.',
		/** Only without the sex in the profile (there are no percentile bands then). */
		gain: 'In the first three months they then gain ~150–200 g a week, later more slowly.',
		pediatrician: 'The pediatrician assesses growth by the whole curve.'
	}
};
