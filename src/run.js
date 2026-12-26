// ============================================================
// GameRun entry - installs all gameplay modules onto the core class
// ============================================================
import { GameRun } from './run-core.js';
import { installResults } from './run-results.js';
import { installMechanics } from './run-mechanics.js';
import { installPhysics } from './run-physics.js';
import { installInteractions } from './run-interactions.js';
import { installBoss } from './run-boss.js';
import { installRenderFx } from './run-render-fx.js';
import { installRender } from './run-render.js';

installResults(GameRun);
installMechanics(GameRun);
installPhysics(GameRun);
installInteractions(GameRun);
installBoss(GameRun);
installRenderFx(GameRun);
installRender(GameRun);

export { GameRun };
