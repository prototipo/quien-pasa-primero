import * as engine from './index';
import { startNetworkEditor } from './ui/network-editor';
import { start } from './ui/controller';
// Compatibility for browser tests and existing educational integrations.
Object.assign(window, { Cruces: engine });
start();

startNetworkEditor();
