<script lang="ts">
	// Notifications: push reminders on this phone.
	import { t } from '#lib/i18n.ts';
	import NotificationSettings from '#lib/components/NotificationSettings.svelte';
	import PageHeader from '#lib/components/PageHeader.svelte';
</script>

<PageHeader title={t.settings.pages.notifications} />
<NotificationSettings />
