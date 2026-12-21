import { fileURLToPath } from 'node:url';
import { mergeConfig } from 'vitest/config';
import projectConfig from '../../vitest.config.ts';

export default mergeConfig(projectConfig, {
  root: fileURLToPath(new URL('../../', import.meta.url)),
  test: {
    setupFiles: [fileURLToPath(new URL('./clock.ts', import.meta.url))],
  },
});
