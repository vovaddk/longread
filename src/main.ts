import './styles/main.css';
import 'virtual:chart.css';
import { initTheme } from './enhance/theme';
import { initProgress } from './enhance/progress';
import { initToc } from './enhance/toc';
import { initNotes } from './enhance/notes';
import { initScrolly } from './enhance/scrolly';
import { initCharts } from './enhance/charts';

// Popover is Baseline 2025; older engines get the polyfill, loaded only when needed.
if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
  await import('@oddbird/popover-polyfill');
}

initTheme();
initProgress();
initToc();
initNotes();
initScrolly();
initCharts();
