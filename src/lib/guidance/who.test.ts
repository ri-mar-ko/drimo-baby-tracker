import { describe, expect, it } from 'vitest';
import {
	curve,
	erf,
	erfc,
	lmsAt,
	normalCdf,
	percentile,
	percentileText,
	probit,
	zScore,
	type GrowthKind,
	type Sex
} from './who';

// Reference values below are read from the WHO files themselves (downloaded 2026-11-07):
// the expanded daily percentile tables (P3, P15, P50, P85, P97 to 3 decimals), the
// expanded daily z-score tables (SD lines) and the monthly "Birth to 5 years" /
// "Birth to 2 years" percentile tables (1 decimal), boys and girls.

const close = (actual: number | null, expected: number, rel: number) => {
	expect(actual).not.toBeNull();
	expect(Math.abs(actual! - expected) / expected).toBeLessThanOrEqual(rel);
};
// Weight is in grams in the app, the WHO tables are in kg.
const unit = (kind: GrowthKind) => (kind === 'weight' ? 1000 : 1);

describe('normal distribution', () => {
	it('erf matches reference values (Python math.erf)', () => {
		const ref: [number, number][] = [
			[0.1, 0.1124629160182849],
			[0.5, 0.5204998778130465],
			[1, 0.8427007929497149],
			[2, 0.9953222650189527],
			[3, 0.9999779095030014]
		];
		for (const [x, v] of ref) {
			expect(erf(x)).toBeCloseTo(v, 14);
			expect(erf(-x)).toBeCloseTo(-v, 14);
			expect(erfc(x)).toBeCloseTo(1 - v, 14);
		}
	});

	it('normalCdf matches reference values, tails included', () => {
		const ref: [number, number][] = [
			[-3, 0.0013498980316300957],
			[-1.881, 0.029985959421269893],
			[-1.036, 0.15010107125827746],
			[0, 0.5],
			[1, 0.8413447460685429],
			[1.96, 0.9750021048517795],
			[2.5, 0.9937903346742238]
		];
		for (const [z, p] of ref) expect(normalCdf(z)).toBeCloseTo(p, 14);
		expect(normalCdf(-8)).toBeGreaterThan(0);
		expect(normalCdf(-8)).toBeLessThan(1e-14);
	});

	it('probit inverts normalCdf (WHO uses ±1.881 for P3/P97, ±1.036 for P15/P85)', () => {
		expect(probit(0.5)).toBeCloseTo(0, 12);
		expect(probit(0.97)).toBeCloseTo(1.881, 3);
		expect(probit(0.85)).toBeCloseTo(1.036, 3);
		expect(probit(0.03)).toBeCloseTo(-1.881, 3);
		for (const q of [0.001, 0.2, 0.42, 0.999]) expect(normalCdf(probit(q))).toBeCloseTo(q, 12);
	});
});

describe('WHO tables', () => {
	it('carries the published L, M, S on a sample day', () => {
		expect(lmsAt('m', 'weight', 0)).toEqual([0.3487, 3.3464, 0.14602]);
		expect(lmsAt('f', 'weight', 0)).toEqual([0.3809, 3.2322, 0.14171]);
		expect(lmsAt('m', 'length', 730)).toEqual([1, 87.8018, 0.03479]);
		expect(lmsAt('f', 'head', 730)).toEqual([1, 47.1799, 0.02958]);
	});

	it('has nothing before birth or after 2 years', () => {
		expect(lmsAt('m', 'weight', -1)).toBeNull();
		expect(lmsAt('m', 'weight', 731)).toBeNull();
		expect(curve('m', 'weight', 50, 800)).toBeNull();
		expect(percentile('f', 'head', 1000, 48)).toBeNull();
		expect(percentile('f', 'weight', 10, 0)).toBeNull();
	});

	it('gives the WHO monthly medians (1 decimal)', () => {
		// [sex, kind, month, P50]; month 24 is day 730.5, half a day past these tables
		const medians: [Sex, GrowthKind, number, number][] = [
			['m', 'weight', 0, 3.3],
			['m', 'weight', 6, 7.9],
			['m', 'weight', 12, 9.6],
			['f', 'weight', 0, 3.2],
			['f', 'weight', 6, 7.3],
			['f', 'weight', 12, 8.9],
			['m', 'length', 0, 49.9],
			['m', 'length', 6, 67.6],
			['m', 'length', 12, 75.7],
			['f', 'length', 0, 49.1],
			['f', 'length', 6, 65.7],
			['f', 'length', 12, 74],
			['m', 'head', 0, 34.5],
			['m', 'head', 6, 43.3],
			['f', 'head', 0, 33.9],
			['f', 'head', 6, 42.2]
		];
		for (const [sex, kind, month, p50] of medians) {
			const v = curve(sex, kind, 50, month * 30.4375)! / unit(kind);
			expect(Math.round(v * 10) / 10, `${sex} ${kind} month ${month}`).toBe(p50);
		}
	});

	it('gives the WHO daily percentile lines, sample days and in between', () => {
		// [sex, kind, day, P3, P15, P50, P85, P97] from the expanded percentile tables
		const rows: [Sex, GrowthKind, number, number, number, number, number, number][] = [
			['m', 'weight', 0, 2.507, 2.865, 3.346, 3.878, 4.35],
			['m', 'weight', 10, 2.717, 3.088, 3.594, 4.158, 4.663],
			['m', 'weight', 45, 3.932, 4.403, 5.04, 5.748, 6.381],
			['m', 'weight', 183, 6.443, 7.081, 7.939, 8.887, 9.73],
			['m', 'weight', 300, 7.425, 8.15, 9.128, 10.213, 11.183],
			['m', 'weight', 730, 9.802, 10.793, 12.148, 13.677, 15.065],
			['f', 'weight', 0, 2.44, 2.779, 3.232, 3.729, 4.166],
			['f', 'weight', 45, 3.623, 4.066, 4.674, 5.359, 5.98],
			['f', 'weight', 183, 5.816, 6.438, 7.302, 8.291, 9.204],
			['f', 'weight', 365, 7.14, 7.891, 8.946, 10.176, 11.331],
			['m', 'length', 0, 46.324, 47.922, 49.884, 51.846, 53.445],
			['m', 'length', 183, 63.617, 65.425, 67.644, 69.862, 71.67],
			['f', 'length', 45, 51.649, 53.334, 55.402, 57.47, 59.155],
			['f', 'length', 300, 66.665, 68.743, 71.293, 73.843, 75.92],
			['m', 'head', 10, 33.21, 34.222, 35.464, 36.706, 37.718],
			['m', 'head', 365, 43.647, 44.732, 46.064, 47.395, 48.48],
			['f', 'head', 0, 31.651, 32.651, 33.879, 35.106, 36.106],
			['f', 'head', 183, 39.757, 40.857, 42.208, 43.558, 44.658]
		];
		const SAMPLE_DAYS = new Set([0, 10, 365, 730]);
		for (const [sex, kind, day, ...lines] of rows) {
			// on a sample day only the 3-decimal rounding; in between the interpolation (≤ 0.15 %)
			const rel = SAMPLE_DAYS.has(day) ? 0.0002 : 0.0015;
			[3, 15, 50, 85, 97].forEach((p, i) =>
				close(curve(sex, kind, p, day)! / unit(kind), lines[i], rel)
			);
		}
	});
});

describe('percentile and zScore', () => {
	it('reads a measurement on a WHO line back as that percentile', () => {
		expect(percentile('m', 'weight', 0, 3346)).toBeCloseTo(50, 1);
		expect(percentile('m', 'weight', 0, 4350)).toBeCloseTo(97, 1);
		expect(percentile('m', 'weight', 0, 2507)).toBeCloseTo(3, 1);
		expect(percentile('f', 'weight', 365, 7891)).toBeCloseTo(15, 1);
		expect(percentile('f', 'length', 0, 51.078)).toBeCloseTo(85, 1);
		expect(percentile('m', 'head', 365, 46.064)).toBeCloseTo(50, 1);
	});

	it('is the inverse of curve', () => {
		for (const p of [1, 3, 15, 42, 50, 85, 97, 99]) {
			const g = curve('f', 'weight', p, 123)!;
			expect(percentile('f', 'weight', 123, g)).toBeCloseTo(p, 8);
		}
	});

	it('uses the WHO restricted rule beyond ±3 SD (SD lines from the z-score tables)', () => {
		// boys, birth: SD3neg 2.080, SD2neg 2.459, SD3 5.031, SD4 5.642 kg
		expect(zScore('m', 'weight', 0, 2080)).toBeCloseTo(-3, 2);
		expect(zScore('m', 'weight', 0, 5031)).toBeCloseTo(3, 2);
		expect(zScore('m', 'weight', 0, 5642)).toBeCloseTo(4, 2);
		// girls, 12 months: SD4 14.721 kg
		expect(zScore('f', 'weight', 365, 14721)).toBeCloseTo(4, 2);
		// length and head are normal (L = 1): plain z, boys 12 months SD2 80.491 cm
		expect(zScore('m', 'length', 365, 80.491)).toBeCloseTo(2, 2);
	});

	it('words the percentile neutrally, tails included', () => {
		expect(percentileText(42.4)).toBe('≈ 42. percentil');
		expect(percentileText(0.3)).toBe('pod 1. percentilom');
		expect(percentileText(99.7)).toBe('nad 99. percentilom');
	});
});
