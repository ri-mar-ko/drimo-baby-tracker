import type { tabs as en } from '../en/tabs';
import type { Shape } from '../shape';

export const tabs = { home: 'Domov', journal: 'Denník', profile: 'Profil' } satisfies Shape<
	typeof en
>;
