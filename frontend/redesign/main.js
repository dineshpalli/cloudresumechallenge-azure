document.addEventListener('DOMContentLoaded', function() {
	/* Stage selector with progressive enhancement */
	const stageButtons = document.querySelectorAll('.stage-btn');
	const stagePanels = document.querySelectorAll('.stage-panel');
	const approach = document.querySelector('.approach');

	if (stageButtons.length > 0 && stagePanels.length > 0) {
		approach.classList.add('stages-enhanced');
		const heroVisual = document.querySelector('.hero-visual');

		stageButtons.forEach(button => {
			button.addEventListener('click', function() {
				const stage = this.getAttribute('data-stage');

				stageButtons.forEach(btn => {
					btn.setAttribute('aria-pressed', btn === this ? 'true' : 'false');
				});

				stagePanels.forEach(panel => {
					panel.classList.remove('active');
					if (panel.getAttribute('data-stage') === stage) {
						panel.classList.add('active');
					}
				});

				if (heroVisual) {
					heroVisual.setAttribute('data-stage', stage);
				}
			});

			button.addEventListener('keydown', function(e) {
				let nextButton;
				if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
					e.preventDefault();
					nextButton = this.nextElementSibling;
					if (!nextButton || !nextButton.classList.contains('stage-btn')) {
						nextButton = stageButtons[0];
					}
				} else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
					e.preventDefault();
					nextButton = this.previousElementSibling;
					if (!nextButton || !nextButton.classList.contains('stage-btn')) {
						nextButton = stageButtons[stageButtons.length - 1];
					}
				}
				if (nextButton) {
					nextButton.focus();
					nextButton.click();
				}
			});
		});
	}

	/* Scroll-synced project index with Intersection Observer */
	const projects = document.querySelectorAll('.project');
	const indexLinks = document.querySelectorAll('.work-index a');

	if (typeof IntersectionObserver !== 'undefined' && projects.length > 0 && indexLinks.length > 0) {
		const observerOptions = {
			root: null,
			rootMargin: '-50% 0px -50% 0px',
			threshold: 0
		};

		let activeArticle = null;

		const observer = new IntersectionObserver(function(entries) {
			entries.forEach(entry => {
				if (entry.isIntersecting) {
					activeArticle = entry.target.getAttribute('id');
				}
			});

			indexLinks.forEach(link => {
				const href = link.getAttribute('href');
				if (href === '#' + activeArticle) {
					link.setAttribute('aria-current', 'location');
				} else {
					link.removeAttribute('aria-current');
				}
			});
		}, observerOptions);

		projects.forEach(project => {
			observer.observe(project);
		});
	}
});
