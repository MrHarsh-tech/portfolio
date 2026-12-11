import { renderPortfolio } from './components/renderSections.js';
import { initInteractions, initThemeToggle } from './utils/interactions.js';
import { initBlackHole } from './webgl/blackhole.js';
import { initShootingStar } from './webgl/shootingStar.js';
import { initCloudSky } from './webgl/cloudSky.js';
import { createVelourButton } from './webgl/velourBolster.js';

function bootstrap() {
  renderPortfolio();
  initInteractions();

  // Initialize WebGL backgrounds
  const blackHole = initBlackHole();
  const shootingStar = initShootingStar();
  const cloudSky = initCloudSky();

  // Initialize theme toggle (includes CloudSky activation)
  initThemeToggle(cloudSky, blackHole, shootingStar);

  // Initialize Velour Bolster theme toggle button
  const themeToggleWrap = document.getElementById('themeToggleWrap');
  if (themeToggleWrap) {
    const isLight = document.documentElement.getAttribute('data-theme') === 'light';
    const velourBtn = createVelourButton(themeToggleWrap, {
      text: isLight ? 'DARK' : 'LIGHT',
      fabric: isLight ? '#123354' : '#2C2E3B',
      textColor: isLight ? '#E8F1FA' : '#F4F4F5'
    });

    // Store velourBtn globally for theme toggle to access
    window.__velourBtn = velourBtn;
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap);
} else {
  bootstrap();
}
