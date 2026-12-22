// WHO Child Growth Standards, birth to 2 years (0–730 days): LMS parameters for
// weight-for-age, length-for-age and head-circumference-for-age, boys and girls.
//
// Generated (script outside the repo) from the official WHO "expanded tables for
// constructing national health cards", z-scores, one row per day with L, M, S,
// downloaded on 2026-11-07 from:
//   Pages: https://www.who.int/tools/child-growth-standards/standards/weight-for-age,
//   …/length-height-for-age, …/head-circumference-for-age
//   https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/weight-for-age/expanded-tables/wfa-boys-zscore-expanded-tables.xlsx?sfvrsn=65cce121_10
//   https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/weight-for-age/expanded-tables/wfa-girls-zscore-expanded-tables.xlsx?sfvrsn=f01bc813_10
//   https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/length-height-for-age/expandable-tables/lhfa-boys-zscore-expanded-tables.xlsx?sfvrsn=7b4a3428_12
//   https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/length-height-for-age/expandable-tables/lhfa-girls-zscore-expanded-tables.xlsx?sfvrsn=27f1e2cb_10
//   https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/head-circumference-for-age/expanded-tables/hcfa-boys-zscore-expanded-tables.xlsx?sfvrsn=2ab1bec8_8
//   https://cdn.who.int/media/docs/default-source/child-growth/child-growth-standards/indicators/head-circumference-for-age/expanded-tables/hcfa-girls-zscore-expanded-tables.xlsx?sfvrsn=3a34b8b0_8
//
// Kept: every day for the first two weeks, every 7 days to 13 weeks, every 14 days to
// 6 months, then monthly (day = round(month × 30.4375)). L, M and S are copied as
// published and interpolated linearly in age-days in between; the worst difference
// against the daily table on the 3rd–97th percentile curves is 0.15 %.
//
// Age is chronological, counted from the birth date. Corrected age for babies born
// preterm is out of scope here: for them the pediatrician reads the chart.
// A percentile is information, never a verdict: the UI words it neutrally and sends
// the parents to the pediatrician, who judges growth by the whole curve.

import { t } from '../i18n';

export type Sex = 'm' | 'f';
export type GrowthKind = 'weight' | 'length' | 'head';
export const MAX_AGE_DAYS = 730;

/** Sample ages in days, shared by all six tables. */
const DAYS: readonly number[] = [
	0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 21, 28, 35, 42, 49, 56, 63, 70, 77, 84, 91, 105,
	119, 133, 147, 161, 175, 213, 244, 274, 304, 335, 365, 396, 426, 457, 487, 517, 548, 578, 609,
	639, 670, 700, 730
];

/** [L, M, S] per entry of DAYS. M is in kg for weight, cm for length and head. */
const LMS: Record<Sex, Record<GrowthKind, readonly (readonly [number, number, number])[]>> = {
	m: {
		weight: [
			[0.3487, 3.3464, 0.14602],
			[0.3127, 3.3174, 0.14693],
			[0.3029, 3.337, 0.14676],
			[0.2959, 3.3627, 0.14647],
			[0.2903, 3.3915, 0.14611],
			[0.2855, 3.4223, 0.14571],
			[0.2813, 3.4545, 0.14528],
			[0.2776, 3.4879, 0.14483],
			[0.2742, 3.5222, 0.14436],
			[0.2711, 3.5576, 0.14388],
			[0.2681, 3.5941, 0.14339],
			[0.2654, 3.6319, 0.1429],
			[0.2628, 3.671, 0.14241],
			[0.2604, 3.7113, 0.14192],
			[0.2581, 3.7529, 0.14142],
			[0.2442, 4.0603, 0.13807],
			[0.2331, 4.3671, 0.13497],
			[0.2237, 4.659, 0.13215],
			[0.2155, 4.9303, 0.1296],
			[0.2081, 5.1817, 0.12729],
			[0.2014, 5.4149, 0.1252],
			[0.1952, 5.6319, 0.1233],
			[0.1894, 5.8346, 0.12157],
			[0.184, 6.0242, 0.12001],
			[0.1789, 6.2019, 0.1186],
			[0.174, 6.369, 0.11732],
			[0.1651, 6.6755, 0.11516],
			[0.1568, 6.9513, 0.11345],
			[0.1492, 7.2018, 0.11212],
			[0.1421, 7.4307, 0.11111],
			[0.1354, 7.6406, 0.11035],
			[0.129, 7.8344, 0.1098],
			[0.1134, 8.2963, 0.10902],
			[0.1019, 8.62, 0.10882],
			[0.0917, 8.9019, 0.10881],
			[0.0821, 9.1618, 0.1089],
			[0.0729, 9.4136, 0.10906],
			[0.0645, 9.646, 0.10925],
			[0.0563, 9.8772, 0.10949],
			[0.0487, 10.0944, 0.10976],
			[0.0412, 10.3139, 0.11008],
			[0.0343, 10.5228, 0.11041],
			[0.0276, 10.7289, 0.11078],
			[0.021, 10.9393, 0.1112],
			[0.0149, 11.1409, 0.11163],
			[0.0087, 11.3478, 0.11212],
			[0.0029, 11.5474, 0.11261],
			[-0.0029, 11.7528, 0.11315],
			[-0.0083, 11.951, 0.11369],
			[-0.0136, 12.1482, 0.11425]
		],
		length: [
			[1, 49.8842, 0.03795],
			[1, 50.0601, 0.03785],
			[1, 50.2359, 0.03775],
			[1, 50.4118, 0.03764],
			[1, 50.5876, 0.03754],
			[1, 50.7635, 0.03744],
			[1, 50.9393, 0.03734],
			[1, 51.1152, 0.03723],
			[1, 51.291, 0.03713],
			[1, 51.4669, 0.03703],
			[1, 51.6427, 0.03693],
			[1, 51.8186, 0.03682],
			[1, 51.9944, 0.03672],
			[1, 52.1702, 0.03662],
			[1, 52.3461, 0.03652],
			[1, 53.3905, 0.03609],
			[1, 54.3881, 0.0357],
			[1, 55.3374, 0.03534],
			[1, 56.2357, 0.03501],
			[1, 57.0851, 0.0347],
			[1, 57.8889, 0.03442],
			[1, 58.6536, 0.03416],
			[1, 59.3872, 0.03392],
			[1, 60.0894, 0.03369],
			[1, 60.7605, 0.03348],
			[1, 61.4013, 0.03329],
			[1, 62.5966, 0.03294],
			[1, 63.6842, 0.03263],
			[1, 64.6744, 0.03236],
			[1, 65.5834, 0.03212],
			[1, 66.4256, 0.03191],
			[1, 67.2132, 0.03174],
			[1, 69.1615, 0.03139],
			[1, 70.6224, 0.03124],
			[1, 71.9714, 0.03117],
			[1, 73.2653, 0.03118],
			[1, 74.5464, 0.03125],
			[1, 75.7391, 0.03137],
			[1, 76.9304, 0.03154],
			[1, 78.0451, 0.03174],
			[1, 79.1613, 0.03197],
			[1, 80.2113, 0.03222],
			[1, 81.234, 0.03249],
			[1, 82.2628, 0.03279],
			[1, 83.2318, 0.0331],
			[1, 84.2074, 0.03342],
			[1, 85.1291, 0.03375],
			[1, 86.0589, 0.0341],
			[1, 86.9392, 0.03445],
			[1, 87.8018, 0.03479]
		],
		head: [
			[1, 34.4618, 0.03686],
			[1, 34.562, 0.03656],
			[1, 34.6622, 0.03625],
			[1, 34.7625, 0.03595],
			[1, 34.8627, 0.03564],
			[1, 34.9629, 0.03533],
			[1, 35.0631, 0.03503],
			[1, 35.1634, 0.03472],
			[1, 35.2636, 0.03441],
			[1, 35.3638, 0.03411],
			[1, 35.464, 0.0338],
			[1, 35.5643, 0.0335],
			[1, 35.6645, 0.03319],
			[1, 35.7647, 0.03288],
			[1, 35.8649, 0.03258],
			[1, 36.5216, 0.03197],
			[1, 37.0926, 0.03148],
			[1, 37.601, 0.03107],
			[1, 38.0609, 0.03072],
			[1, 38.4824, 0.03041],
			[1, 38.8724, 0.03014],
			[1, 39.2368, 0.0299],
			[1, 39.5797, 0.02969],
			[1, 39.9033, 0.0295],
			[1, 40.2096, 0.02933],
			[1, 40.5008, 0.02918],
			[1, 41.0436, 0.02893],
			[1, 41.5394, 0.02872],
			[1, 41.9939, 0.02855],
			[1, 42.4115, 0.02841],
			[1, 42.7957, 0.0283],
			[1, 43.1495, 0.02821],
			[1, 43.9791, 0.02804],
			[1, 44.5384, 0.02796],
			[1, 45.0007, 0.02792],
			[1, 45.4004, 0.0279],
			[1, 45.7593, 0.02789],
			[1, 46.0637, 0.02789],
			[1, 46.3421, 0.02789],
			[1, 46.5834, 0.02791],
			[1, 46.809, 0.02792],
			[1, 47.0088, 0.02795],
			[1, 47.1936, 0.02797],
			[1, 47.3718, 0.028],
			[1, 47.5341, 0.02803],
			[1, 47.6931, 0.02806],
			[1, 47.8399, 0.0281],
			[1, 47.985, 0.02814],
			[1, 48.1198, 0.02817],
			[1, 48.2494, 0.02821]
		]
	},
	f: {
		weight: [
			[0.3809, 3.2322, 0.14171],
			[0.3259, 3.1957, 0.14578],
			[0.3101, 3.2104, 0.14637],
			[0.2986, 3.2315, 0.14657],
			[0.2891, 3.2558, 0.14658],
			[0.281, 3.2821, 0.14646],
			[0.2737, 3.3099, 0.14626],
			[0.2671, 3.3388, 0.146],
			[0.2609, 3.3687, 0.14569],
			[0.2551, 3.3995, 0.14534],
			[0.2497, 3.4314, 0.14498],
			[0.2446, 3.4643, 0.14459],
			[0.2397, 3.4983, 0.1442],
			[0.2349, 3.5333, 0.1438],
			[0.2304, 3.5693, 0.14339],
			[0.2024, 3.8352, 0.1406],
			[0.1789, 4.0987, 0.13805],
			[0.1582, 4.3476, 0.13583],
			[0.1395, 4.5793, 0.13392],
			[0.1224, 4.795, 0.13228],
			[0.1065, 4.9959, 0.13087],
			[0.0918, 5.1842, 0.12966],
			[0.0779, 5.3618, 0.12861],
			[0.0648, 5.5295, 0.1277],
			[0.0525, 5.6883, 0.12691],
			[0.0407, 5.8393, 0.12622],
			[0.0188, 6.1202, 0.12507],
			[-0.0013, 6.3761, 0.12417],
			[-0.0198, 6.6099, 0.12346],
			[-0.0369, 6.8238, 0.12291],
			[-0.0529, 7.0205, 0.12248],
			[-0.0678, 7.2029, 0.12217],
			[-0.1039, 7.6416, 0.12178],
			[-0.1292, 7.9534, 0.12181],
			[-0.1507, 8.2259, 0.12199],
			[-0.1698, 8.4769, 0.12222],
			[-0.1873, 8.7207, 0.12247],
			[-0.2022, 8.9462, 0.12267],
			[-0.216, 9.1722, 0.12283],
			[-0.2277, 9.3861, 0.12294],
			[-0.2385, 9.6038, 0.12299],
			[-0.2478, 9.8124, 0.12303],
			[-0.2561, 10.0196, 0.12305],
			[-0.2637, 10.2324, 0.12309],
			[-0.2702, 10.4372, 0.12315],
			[-0.2763, 10.6481, 0.12324],
			[-0.2814, 10.8521, 0.12335],
			[-0.2862, 11.0633, 0.12351],
			[-0.2903, 11.2684, 0.12369],
			[-0.294, 11.4741, 0.12389]
		],
		length: [
			[1, 49.1477, 0.0379],
			[1, 49.3166, 0.03783],
			[1, 49.4854, 0.03776],
			[1, 49.6543, 0.0377],
			[1, 49.8232, 0.03763],
			[1, 49.9921, 0.03756],
			[1, 50.1609, 0.03749],
			[1, 50.3298, 0.03742],
			[1, 50.4987, 0.03735],
			[1, 50.6676, 0.03728],
			[1, 50.8365, 0.03722],
			[1, 51.0053, 0.03715],
			[1, 51.1742, 0.03708],
			[1, 51.3431, 0.03701],
			[1, 51.512, 0.03694],
			[1, 52.4695, 0.03669],
			[1, 53.3809, 0.03647],
			[1, 54.2454, 0.03627],
			[1, 55.0642, 0.03609],
			[1, 55.8406, 0.03593],
			[1, 56.5767, 0.03578],
			[1, 57.2761, 0.03564],
			[1, 57.9436, 0.03552],
			[1, 58.5816, 0.0354],
			[1, 59.1922, 0.0353],
			[1, 59.7773, 0.0352],
			[1, 60.8795, 0.03503],
			[1, 61.8988, 0.03488],
			[1, 62.8423, 0.03476],
			[1, 63.7196, 0.03466],
			[1, 64.5422, 0.03457],
			[1, 65.3214, 0.03451],
			[1, 67.2842, 0.03441],
			[1, 68.7732, 0.0344],
			[1, 70.1463, 0.03444],
			[1, 71.4656, 0.03452],
			[1, 72.7788, 0.03464],
			[1, 74.0049, 0.03479],
			[1, 75.2297, 0.03496],
			[1, 76.377, 0.03514],
			[1, 77.5258, 0.03534],
			[1, 78.6055, 0.03555],
			[1, 79.6559, 0.03576],
			[1, 80.7121, 0.03598],
			[1, 81.708, 0.0362],
			[1, 82.7116, 0.03643],
			[1, 83.6595, 0.03665],
			[1, 84.6154, 0.03689],
			[1, 85.5184, 0.03711],
			[1, 86.4008, 0.03733]
		],
		head: [
			[1, 33.8787, 0.03496],
			[1, 33.975, 0.03479],
			[1, 34.0714, 0.03461],
			[1, 34.1677, 0.03444],
			[1, 34.264, 0.03426],
			[1, 34.3603, 0.03409],
			[1, 34.4566, 0.03391],
			[1, 34.5529, 0.03374],
			[1, 34.6493, 0.03356],
			[1, 34.7456, 0.03339],
			[1, 34.8419, 0.03321],
			[1, 34.9382, 0.03304],
			[1, 35.0345, 0.03286],
			[1, 35.1309, 0.03269],
			[1, 35.2272, 0.03251],
			[1, 35.843, 0.03231],
			[1, 36.3761, 0.03215],
			[1, 36.8472, 0.03202],
			[1, 37.2711, 0.03191],
			[1, 37.6584, 0.03182],
			[1, 38.0167, 0.03173],
			[1, 38.3516, 0.03166],
			[1, 38.6673, 0.03158],
			[1, 38.9661, 0.03152],
			[1, 39.2501, 0.03146],
			[1, 39.521, 0.0314],
			[1, 40.0284, 0.0313],
			[1, 40.4946, 0.03121],
			[1, 40.9239, 0.03112],
			[1, 41.32, 0.03105],
			[1, 41.6861, 0.03098],
			[1, 42.0253, 0.03091],
			[1, 42.8278, 0.03075],
			[1, 43.3753, 0.03063],
			[1, 43.8309, 0.03053],
			[1, 44.2273, 0.03044],
			[1, 44.5865, 0.03035],
			[1, 44.894, 0.03027],
			[1, 45.1779, 0.03019],
			[1, 45.4255, 0.03012],
			[1, 45.6582, 0.03005],
			[1, 45.865, 0.02999],
			[1, 46.0571, 0.02993],
			[1, 46.2431, 0.02987],
			[1, 46.4135, 0.02982],
			[1, 46.5814, 0.02977],
			[1, 46.7375, 0.02972],
			[1, 46.8931, 0.02967],
			[1, 47.0388, 0.02962],
			[1, 47.1799, 0.02958]
		]
	}
};

/** App units: grams for weight, cm for length and head. WHO tables use kg for weight. */
const UNIT: Record<GrowthKind, number> = { weight: 1000, length: 1, head: 1 };

/** L, M, S at an age, linear between the sample days; null outside 0–730 days. */
export function lmsAt(
	sex: Sex,
	kind: GrowthKind,
	ageDays: number
): [number, number, number] | null {
	if (!(ageDays >= 0 && ageDays <= MAX_AGE_DAYS)) return null;
	const rows = LMS[sex][kind];
	let hi = 1;
	while (hi < DAYS.length - 1 && DAYS[hi] < ageDays) hi++;
	const lo = hi - 1;
	const f = (ageDays - DAYS[lo]) / (DAYS[hi] - DAYS[lo]);
	const [a, b] = [rows[lo], rows[hi]];
	return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}

/** The measurement at a z-score, in table units (Box-Cox inverse). */
function valueAtZ([L, M, S]: readonly [number, number, number], z: number): number {
	return L === 0 ? M * Math.exp(S * z) : M * Math.pow(1 + L * S * z, 1 / L);
}

/**
 * Like valueAtZ, but beyond ±3 SD the WHO restricted rule: the distance between
 * the 2 and 3 SD lines is carried on linearly, so a skewed curve does not run off.
 */
function lineAtZ(lms: readonly [number, number, number], z: number): number {
	if (z > 3) {
		const sd3 = valueAtZ(lms, 3);
		return sd3 + (z - 3) * (sd3 - valueAtZ(lms, 2));
	}
	if (z < -3) {
		const sd3 = valueAtZ(lms, -3);
		return sd3 + (z + 3) * (valueAtZ(lms, -2) - sd3);
	}
	return valueAtZ(lms, z);
}

/** WHO z-score of a measurement in app units, or null outside 0–730 days. */
export function zScore(sex: Sex, kind: GrowthKind, ageDays: number, value: number): number | null {
	const lms = lmsAt(sex, kind, ageDays);
	if (!lms || !(value > 0)) return null;
	const [L, M, S] = lms;
	const x = value / UNIT[kind];
	const z = L === 0 ? Math.log(x / M) / S : (Math.pow(x / M, L) - 1) / (L * S);
	if (z > 3) {
		const sd3 = valueAtZ(lms, 3);
		return 3 + (x - sd3) / (sd3 - valueAtZ(lms, 2));
	}
	if (z < -3) {
		const sd3 = valueAtZ(lms, -3);
		return -3 + (x - sd3) / (valueAtZ(lms, -2) - sd3);
	}
	return z;
}

/** Percentile (0–100) of a measurement in app units, or null outside 0–730 days. */
export function percentile(
	sex: Sex,
	kind: GrowthKind,
	ageDays: number,
	value: number
): number | null {
	const z = zScore(sex, kind, ageDays, value);
	return z === null ? null : 100 * normalCdf(z);
}

/** The p-th percentile (0 < p < 100) at an age, in app units, or null outside 0–730 days. */
export function curve(sex: Sex, kind: GrowthKind, p: number, ageDays: number): number | null {
	const lms = lmsAt(sex, kind, ageDays);
	if (!lms || !(p > 0 && p < 100)) return null;
	return lineAtZ(lms, probit(p / 100)) * UNIT[kind];
}

/** "≈ 42nd percentile", with the tails said as "below 1st" / "above 99th". */
export function percentileText(p: number): string {
	return t.growthDetail.percentileShort(Math.round(p));
}

// --- Normal distribution ---------------------------------------------------------

const SQRT2 = Math.SQRT2;
const TWO_OVER_SQRT_PI = 2 / Math.sqrt(Math.PI);

/** Maclaurin series of erf; accurate to ~1e-15 for |x| < 2.5. */
function erfSeries(x: number): number {
	let term = x;
	let sum = x;
	for (let n = 1; n < 200; n++) {
		term *= (-x * x) / n;
		const add = term / (2 * n + 1);
		sum += add;
		if (Math.abs(add) < 1e-17 * Math.abs(sum)) break;
	}
	return TWO_OVER_SQRT_PI * sum;
}

/** Continued fraction of erfc for x ≥ 2.5: e^(−x²)/√π · 1/(x + ½/(x + 1/(x + 3⁄2/(x + …)))). */
function erfcFraction(x: number): number {
	let f = x;
	for (let k = 120; k >= 1; k--) f = x + k / 2 / f;
	return Math.exp(-x * x) / Math.sqrt(Math.PI) / f;
}

export function erf(x: number): number {
	if (x < 0) return -erf(-x);
	return x < 2.5 ? erfSeries(x) : 1 - erfcFraction(x);
}

export function erfc(x: number): number {
	if (x < 0) return 2 - erfc(-x);
	return x < 2.5 ? 1 - erfSeries(x) : erfcFraction(x);
}

/** Standard normal CDF; the tail is taken from erfc so it keeps its precision. */
export function normalCdf(z: number): number {
	return z < 0 ? erfc(-z / SQRT2) / 2 : 1 - erfc(z / SQRT2) / 2;
}

const probits = new Map<number, number>();

/** Inverse of normalCdf by bisection (to double precision), cached per p. */
export function probit(q: number): number {
	let z = probits.get(q);
	if (z !== undefined) return z;
	let lo = -40;
	let hi = 40;
	for (let i = 0; i < 200 && hi - lo > 1e-15; i++) {
		const mid = (lo + hi) / 2;
		if (normalCdf(mid) < q) lo = mid;
		else hi = mid;
	}
	z = (lo + hi) / 2;
	probits.set(q, z);
	return z;
}
