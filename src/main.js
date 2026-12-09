import { renderPortfolio } from './components/renderSections.js';
import { initInteractions } from './utils/interactions.js';
import { initBlackHole } from './webgl/blackhole.js';
import { initShootingStar } from './webgl/shootingStar.js';

function bootstrap() {
  renderPortfolio();
  initInteractions();
  initBlackHole();
  initShootingStar();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
