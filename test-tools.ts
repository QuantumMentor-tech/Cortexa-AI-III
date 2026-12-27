import { ALL_AI_TOOLS } from './src/ai-tools/index';
console.log('Tools:', ALL_AI_TOOLS.map(t => t.name).filter(n => !/^[a-zA-Z0-9_-]+$/.test(n)));
