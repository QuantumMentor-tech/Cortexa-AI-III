const fs = require('fs');
const file = 'src/components/modules/SidebarRight.tsx';
let f = fs.readFileSync(file, 'utf8');

f = f.replace(
  "import ChatContextBar from './sidebar-right/ChatContextBar';",
  "import ChatContextBar from './sidebar-right/ChatContextBar';\nimport MarkdownWorkspace from './MarkdownWorkspace';"
);

f = f.replace(
  /className=\{`text-\[11px\] font-bold uppercase tracking-\[0\.2em\] transition-all duration-300 \$\{rightPanelMode === 'terminal' \? 'text-white' : 'text-white\/20 hover:text-white\/40'\}`\}\r?\n\s*>\r?\n\s*logs\r?\n\s*<\/button>\r?\n\s*<\/div>/,
  `className={\`text-[11px] font-bold uppercase tracking-[0.2em] transition-all duration-300 \${rightPanelMode === 'terminal' ? 'text-white' : 'text-white/20 hover:text-white/40'}\`}
                                >
                                    logs
                                </button>
                                <div className="h-3 w-[1px] bg-white/10"></div>
                                <button
                                    onClick={() => { playClick(); setRightPanelMode('workspace'); }}
                                    className={\`text-[11px] font-bold uppercase tracking-[0.2em] transition-all duration-300 \${rightPanelMode === 'workspace' ? 'text-white' : 'text-white/20 hover:text-white/40'}\`}
                                >
                                    workspace
                                </button>
                            </div>`
);

f = f.replace(
  /\) :\s*\(\r?\n\s*<div className="flex-1 overflow-hidden flex flex-col px-6 py-4">\r?\n\s*<div className="flex-1 rounded-2xl overflow-hidden border border-white\/5 bg-black\/20 shadow-inner">\r?\n\s*<LogTerminal logs=\{logs\} className="flex-1" \/>\r?\n\s*<\/div>\r?\n\s*<\/div>\r?\n\s*\)}/,
  `) : rightPanelMode === 'terminal' ? (
                            <div className="flex-1 overflow-hidden flex flex-col px-6 py-4">
                                <div className="flex-1 rounded-2xl overflow-hidden border border-white/5 bg-black/20 shadow-inner">
                                    <LogTerminal logs={logs} className="flex-1" />
                                </div>
                            </div>
                        ) : (
                            <div className="flex-1 overflow-hidden flex flex-col p-4 bg-[#0a0a0a] rounded-3xl m-2 border border-white/5 shadow-2xl">
                                <MarkdownWorkspace notesPath="" />
                            </div>
                        )}`
);

fs.writeFileSync(file, f);
console.log('done');
