import React from 'react';
import { BookOpen, Globe, ExternalLink } from 'lucide-react';

export default function SemanticSidebar({ targetClass, targetClassDescription, targetClassDocs, shapeDescription, focusedField, currentData }) {
    const isSchemaOrg = (uri) => uri?.includes('schema.org');

    // Determine what to display
    const currentDocs = focusedField?.moreInfo || (focusedField?.parentShape ? null : targetClassDocs);
    const displayClass = focusedField?.parentShape?.targetClass || targetClass;
    const displayDescription = focusedField?.parentShape?.description || targetClassDescription;
    const displayShapeDoc = focusedField?.parentShape ? null : shapeDescription;

    return (
        <div className="space-y-6">
            <div className="p-6 bg-gradient-to-br from-indigo-900/40 to-slate-900 border border-indigo-500/30 rounded-2xl shadow-xl">
                <div className="flex items-center gap-3 mb-4">
                    <div className="p-2 bg-indigo-500 rounded-lg shadow-lg shadow-indigo-500/20">
                        <Globe size={24} className="text-white" />
                    </div>
                    <div>
                        <h2 className="text-lg font-bold text-white">Semantic Context</h2>
                        <p className="text-xs text-indigo-300">Linked Data Intelligence</p>
                    </div>
                </div>

                <div className="space-y-4">
                    {/* Focus Property Info */}
                    {focusedField && (
                        <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/30 rounded-xl animate-in fade-in zoom-in duration-300">
                            <div className="flex justify-between items-start">
                                <h3 className="text-[10px] font-black text-blue-400 uppercase tracking-widest mb-1">Current Property</h3>
                                {focusedField.moreInfo && (
                                    <a href={focusedField.moreInfo} target="_blank" rel="noopener noreferrer" className="text-blue-400 hover:text-white transition-colors">
                                        <ExternalLink size={12} />
                                    </a>
                                )}
                            </div>
                            <p className="text-sm font-bold text-white mb-1">{focusedField.name}</p>
                            <code className="text-[10px] text-blue-300 font-mono break-all opacity-70 block mb-2">{focusedField.id}</code>
                            {focusedField.description && (
                                <p className="text-xs text-slate-400 leading-relaxed italic border-l-2 border-blue-500/20 pl-2">
                                    "{focusedField.description}"
                                </p>
                            )}
                        </div>
                    )}

                    <div className="text-sm text-slate-300">
                        <div className="flex justify-between items-center mb-2">
                            <p className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                                {focusedField?.parentShape ? 'Parent Class Context:' : 'Target Class:'}
                            </p>
                            {targetClassDocs && !focusedField?.parentShape && (
                                <a href={targetClassDocs} target="_blank" rel="noopener noreferrer" className="text-slate-500 hover:text-white transition-colors">
                                    <ExternalLink size={12} />
                                </a>
                            )}
                        </div>
                        <code className="block bg-black/50 p-2 rounded text-green-400 font-mono text-xs break-all border border-slate-800">
                            {displayClass}
                        </code>
                    </div>

                    {(displayShapeDoc || displayDescription) && (
                        <div className="mt-4 p-3 bg-indigo-500/10 rounded-xl border border-indigo-500/20 text-xs text-indigo-200">
                            {displayShapeDoc && (
                                <div className="mb-2 last:mb-0">
                                    <strong>Shape Doc:</strong><br />
                                    <span className="text-slate-400">{displayShapeDoc}</span>
                                </div>
                            )}
                            {displayDescription && (
                                <div className="last:mb-0">
                                    <strong>{isSchemaOrg(displayClass) ? 'Schema.org Definition:' : 'Definition:'}</strong><br />
                                    <span className="text-slate-400">{displayDescription}</span>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            </div>

            {/* Dynamic Suggestions based on Input */}
            {currentData && currentData['http://schema.org/address'] && (
                <div className="p-4 border border-slate-700 rounded-xl animate-pulse bg-slate-800/50">
                    <div className="flex gap-2 items-center text-yellow-400 mb-2">
                        <BookOpen size={16} />
                        <span className="font-bold text-sm">Validierungs-Hinweis</span>
                    </div>
                    <p className="text-xs text-slate-400">
                        Du bearbeitest gerade eine verschachtelte <strong>PostalAddress</strong>.
                        Stelle sicher, dass die PLZ zum Land passt (wird serverseitig via SHACL geprüft).
                    </p>
                </div>
            )}
        </div>
    );
}