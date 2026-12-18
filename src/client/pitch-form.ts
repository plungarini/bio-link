const form = document.querySelector<HTMLFormElement>('#pitchForm');

form?.addEventListener('submit', (event) => {
	event.preventDefault();
	const email = form.querySelector<HTMLInputElement>('#pitchEmail')?.value;
	const message = form.querySelector<HTMLTextAreaElement>('#pitchMessage')?.value;
	if (!email || !message) return;
	const subject = encodeURIComponent('Even Hub - App Idea');
	const body = encodeURIComponent(`From: ${email}\n\n${message}`);
	window.open(`mailto:${form.dataset['mailto']}?subject=${subject}&body=${body}`);
	const sent = form.querySelector<HTMLElement>('#formSent');
	if (sent) sent.hidden = false;
	form.reset();
	window.umami?.track('pitch_mailto_open');
});

export {};
