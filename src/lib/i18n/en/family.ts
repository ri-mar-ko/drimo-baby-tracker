// Family and sharing: members and roles, invitations, and report links.
// The role names themselves come from the role labels next to the Role type.
import { pluralEn } from '../grammar';

export const family = {
	/** What each role may do, under its name. */
	roles: {
		parent: 'Logs, sets up, invites and shares. Two at most.',
		carer: 'Logs and edits entries. No settings, export or invitations.',
		viewer: 'Sees everything live, logs nothing. Grandparents, for example.'
	},
	/** The signed-in member in the list. */
	me: (name: string) => `${name} (you)`,
	edit: 'edit',
	limits: (parents: number, others: number) =>
		`A family can have up to ${parents} ${pluralEn(parents, 'parent', 'parents')} and ${others} ${pluralEn(others, 'other', 'others')} (caregivers and viewers).`,
	demoTitle: 'Demo: view as',
	demoNote: 'Demo only: switches what the role sees and can do. Invitations need signing in.',
	invite: {
		title: 'Invitation',
		button: 'Invite to the family',
		creating: 'Creating invitation…',
		linkNote:
			'Send this link only to the person you are inviting. It works once, within 7 days, and gives the role from the invitation.',
		copy: 'Copy',
		notInDemo: 'You can’t invite in demo mode.',
		sheetTitle: 'Who are you inviting?',
		full: 'Full. Remove someone first.',
		/** The text sent with the link: the role and the baby's name. */
		shareText: (role: string, name: string) => `Invitation (${role}), ${name}:`,
		offline: 'An invitation needs internet. Connect and try again.',
		failed: 'Couldn’t create the invitation'
	},
	member: {
		roleFailed: 'Couldn’t change the role',
		removed: (name: string) => `${name} no longer has access`,
		removeFailed: 'Couldn’t remove',
		/** The member's name is shown in bold. */
		confirm: (name: string) => ({
			before: 'Remove ',
			bold: name,
			after:
				' from the family? They lose access to the entries at once. Entries they logged stay. To come back, they need a new invitation.'
		}),
		remove: 'Remove',
		keep: 'Keep',
		removeFromFamily: 'Remove from the family',
		removeNote: 'Entries they logged stay. To come back, they need a new invitation.'
	},
	link: {
		title: 'Report link',
		create: 'Create a link for a doctor or family',
		copied: 'Link copied',
		copyFallback: 'Link created. Copy it from the list.',
		copy: 'Copy link',
		revoke: 'Cancel link',
		/** A number of days, for the period and the validity. */
		days: (n: number) => `${n} ${pluralEn(n, 'day', 'days')}`,
		allTopics: 'everything',
		createdOn: (date: string) => `created ${date}`,
		expired: 'expired',
		validUntil: (date: string) => `valid until ${date}`,
		note: 'Anyone with the link sees the report without signing in: a copy of the data from when it was made, not live access. The link expires by itself and can be canceled at any time. If someone should follow along, invite them as “Viewer”.',
		parentsOnly: 'Parents can invite and share.',
		/** The title of the shared link: the baby's name. */
		shareTitle: (name: string) => `Report: ${name}`,
		offline: 'A link needs internet. Connect and try again.',
		failed: 'Couldn’t create the link',
		revoked: 'Link canceled',
		revokeFailed: 'Couldn’t cancel the link',
		revokeTitle: 'Cancel the link?',
		revokeBody: (date: string) =>
			`Anyone with the report link from ${date} can no longer open it. It can’t be restored; you can only make a new one.`,
		keepValid: 'Keep it',
		period: 'Period',
		contents: 'What it includes',
		valid: 'Valid for',
		creating: 'Creating…',
		createAndSend: 'Create and send link',
		sheetNote:
			'Only the chosen topics for the chosen period are copied into the link. Name and date of birth are always in the report.'
	}
};
