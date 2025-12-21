import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Globe, Database, Book, ExternalLink, ShieldCheck } from 'lucide-react';

export default function SemanticInspector({ item, onClose }) {
    if (!item) return null;

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-end p-6 bg-black/60 backdrop-blur-sm"
            onClick={onClose}
        >
            <motion.div
                initial={{ x: 300, opacity: 0 }}
                animate={{ x: 0, opacity: 1 }}
                exit={{ x: 300, opacity: 0 }}
                className="w-full max-w-md h-full bg-slate-900 border border-slate-700 rounded-3xl shadow-2xl overflow-hidden flex flex-col"
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div className="p-6 border-b border-slate-800 flex justify-between items-center bg-gradient-to-r from-blue-900/20 to-transparent">
                    <div className="flex items-center gap-3">
                        <div className="p-2 bg-blue-500 rounded-xl">
                            <Book size={20} className="text-white" />
                        </div>
                        <div>
                            <h2 className="text-lg font-bold text-white leading-tight">Semantic Inspector</h2>
                            <p className="text-[10px] text-blue-400 font-bold uppercase tracking-wider">Ontology Definition</p>
                        </div>
                    </div>
                    <button onClick={onClose} className="p-2 hover:bg-slate-800 rounded-full text-slate-400 transition-colors">
                        <X size={20} />
                    </button>
                </div>

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-8 space-y-8">
                    {/* Basic Info */}
                    <div>
                        <h3 className="text-xs font-bold text-slate-500 uppercase tracking-widest mb-4">Element Details</h3>
                        <div className="space-y-4">
                            <div>
                                <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Property Label</label>
                                <p className="text-xl font-semibold text-white">{item.name}</p>
                            </div>
                            <div>
                                <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Technical URI</label>
                                <code className="block p-3 bg-black/40 border border-slate-800 rounded-xl text-xs text-blue-300 break-all font-mono leading-relaxed">
                                    {item.id}
                                </code>
                            </div>
                        </div>
                    </div>

                    {/* Ontology Section */}
                    <div className="bg-slate-800/50 rounded-2xl p-6 border border-slate-700/50">
                        <div className="flex items-center gap-2 mb-4 text-purple-400">
                            <Globe size={18} />
                            <h3 className="text-sm font-bold uppercase tracking-wide">Ontology Context</h3>
                        </div>
                        <div className="space-y-4">
                            <div>
                                <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Description</label>
                                <p className="text-sm text-slate-300 leading-relaxed italic">
                                    {item.description || "No official description found in the loaded SHACL/Ontology definitions."}
                                </p>
                            </div>
                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">Datatype</label>
                                    <div className="flex items-center gap-2 text-emerald-400 text-xs font-mono">
                                        <Database size={12} />
                                        <span>{item.datatype?.split('#').pop() || "rdfs:Resource"}</span>
                                    </div>
                                </div>
                                <div>
                                    <label className="text-[10px] text-slate-400 uppercase font-bold mb-1 block">SHACL Shape</label>
                                    <div className="flex items-center gap-2 text-orange-400 text-xs font-mono">
                                        <ShieldCheck size={12} />
                                        <span>{item.required ? "sh:minCount 1" : "sh:minCount 0"}</span>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* External Link */}
                    <a
                        href={item.moreInfo || item.id}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between p-4 bg-blue-600 hover:bg-blue-500 rounded-2xl text-white font-bold transition-all group shadow-lg shadow-blue-600/20"
                    >
                        <div className="flex items-center gap-3">
                            <ExternalLink size={18} />
                            <span>View on Linked Data Server</span>
                        </div>
                    </a>
                </div>

                {/* Footer */}
                <div className="p-6 bg-slate-950/50 border-t border-slate-800 text-[10px] text-slate-500 uppercase tracking-widest text-center">
                    BAMF DigA • Semantic UI Framework v2.0
                </div>
            </motion.div>
        </motion.div>
    );
}
