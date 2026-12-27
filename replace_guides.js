const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, 'src', 'components', 'modals', 'SettingsModal.tsx');
let content = fs.readFileSync(filePath, 'utf8');

const newContent = `                                <div className="space-y-6">
                                    <div className="bg-[#121212] border border-white/10 rounded-2xl p-6 md:p-10 flex flex-col items-center justify-center text-center hover:border-red-500/30 transition-all duration-500 group mt-4">
                                        <div className="w-16 h-16 bg-red-500/10 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 group-hover:bg-red-500/20 transition-all duration-500 border border-red-500/10">
                                            <svg className="w-7 h-7 text-red-500" fill="currentColor" viewBox="0 0 24 24"><path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z"/></svg>
                                        </div>
                                        <h3 className="text-xl font-bold text-white tracking-tight mb-2">Official Video Guides</h3>
                                        <p className="text-sm text-white/40 mb-8 max-w-sm leading-relaxed">Watch our latest tutorials and discover how to unlock the full potential of Stonic AI in your daily workflow.</p>
                                        
                                        <button 
                                            onClick={() => {
                                                const url = 'https://youtube.com/@iuspacee?si=dSzZh9ycmQRJSUII';
                                                // @ts-ignore
                                                window.electronAPI?.invoke?.('open-external-link', url).catch(() => window.open(url, '_blank'));
                                            }}
                                            className="px-8 py-3.5 bg-red-600 hover:bg-red-500 text-white rounded-xl font-bold text-[13px] transition-all active:scale-[0.98] flex items-center gap-3 shadow-lg shadow-red-600/20"
                                        >
                                            Watch Tutorials on YouTube
                                            <svg className="w-4 h-4 ml-1" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
                                        </button>
                                    </div>
                                </div>`;

let lines = content.split('\n');

// Delete lines 352 to 459 (index 351 to 458 included). Total lines to remove: 459 - 352 + 1 = 108
lines.splice(351, 108, newContent);

fs.writeFileSync(filePath, lines.join('\n'));
console.log("Replaced via exact line indices (351 to 458)");
