/**
 * The shape a translation must have: the same keys as the English namespace,
 * a string where English has a string and a function with the same arguments
 * where English has a function. Used as `satisfies Shape<typeof en>`, so a
 * missing or extra key is a type error.
 */
export type Shape<T> = T extends (...args: infer A) => infer R
	? (...args: A) => Shape<R>
	: T extends string
		? string
		: { [K in keyof T]: Shape<T[K]> };
