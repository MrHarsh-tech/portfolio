import { renderPortfolio } from './components/renderSections.js';
import { initInteractions } from './utils/interactions.js';
import { initBlackHole } from './webgl/blackhole.js';

function bootstrap() {
  renderPortfolio();
  initInteractions();
  initBlackHole();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
