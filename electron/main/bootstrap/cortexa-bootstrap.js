const fs = require('fs');
const path = require('path');
const { getWorkspacePath } = require('../shared/paths');

function getCortexaBootstrapDir(app) {
  const root = getWorkspacePath(app);
  const current = path.join(root, '.cortexa');
  if (fs.existsSync(current)) return current;
  return ['.codexa', '.stonic'].map((name) => path.join(root, name)).find((folder) => fs.existsSync(folder)) ?? current;
}

function getCortexaMemoryDir(app) {
  return path.join(getCortexaBootstrapDir(app), 'memory');
}

function ensureCortexaDirectories(app) {
  try {
    const notesPath = getWorkspacePath(app);
    if (!fs.existsSync(notesPath)) {
      fs.mkdirSync(notesPath, { recursive: true });
      console.log('Created the Cortexa AI workspace:', notesPath);
    }

    const cortexaDir = getCortexaBootstrapDir(app);
    const memoryDir = getCortexaMemoryDir(app);

    if (!fs.existsSync(cortexaDir)) fs.mkdirSync(cortexaDir, { recursive: true });
    if (!fs.existsSync(memoryDir)) fs.mkdirSync(memoryDir, { recursive: true });

    const userMdPath = path.join(cortexaDir, 'USER.md');
    if (!fs.existsSync(userMdPath)) {
      fs.writeFileSync(
        userMdPath,
        '# About You\n\n*Cortexa learns about you over time and updates this file.*\n\n- **Name:** \n- **Preferred Language:** \n- **Timezone:** \n- **Notes:** \n\n## Context\n\n*(Projects, preferences, and things Cortexa has learned about you.)*\n',
        'utf8'
      );
      console.log('[Bootstrap] Created default USER.md');
    }

    const memoryMdPath = path.join(cortexaDir, 'MEMORY.md');
    if (!fs.existsSync(memoryMdPath)) {
      fs.writeFileSync(
        memoryMdPath,
        '# Cortexa AI Long-Term Memory\n\n*Important facts, decisions, and context that Cortexa remembers across sessions.*\n\n---\n\n*(Cortexa will automatically add memories here as you interact.)*\n',
        'utf8'
      );
      console.log('[Bootstrap] Created default MEMORY.md');
    }

    console.log('[Bootstrap] Data directory ready:', cortexaDir);
    return notesPath;
  } catch (error) {
    console.error('Failed to create Cortexa directories:', error);
    return null;
  }
}

module.exports = {
  ensureCortexaDirectories,
  getCortexaBootstrapDir,
  getCortexaMemoryDir,
};
