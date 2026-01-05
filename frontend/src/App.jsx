import React, { useState, useEffect, useCallback } from 'react';
import DynamicForm from './components/DynamicForm';
import SemanticSidebar from './components/SemanticSidebar';
import SemanticInspector from './components/SemanticInspector';
import ChatInterface from './components/ChatInterface';
import { Play, FileJson, Layers, Share2, Code2, RefreshCw, ChevronLeft, ChevronRight, Database, AlertCircle, Palette, Layout } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

// Code Editor Imports
import Editor from 'react-simple-code-editor';
import Prism from 'prismjs';
import 'prismjs/components/prism-turtle';
import 'prismjs/themes/prism-tomorrow.css'; // Base theme

function App() {
    const [shapeTtl, setShapeTtl] = useState('');
    const [allShapes, setAllShapes] = useState([]);
    const [activeShapeIdx, setActiveShapeIdx] = useState(0);
    const [formData, setFormData] = useState({});
    const [serializedOutput, setSerializedOutput] = useState('');
    const [serialFormat, setSerialFormat] = useState('compacted');
    const [isGenerating, setIsGenerating] = useState(false);
    const [editorTheme, setEditorTheme] = useState('default');
    const [inspectItem, setInspectItem] = useState(null);
    const [shapeFiles, setShapeFiles] = useState([]);
    const [selectedFile, setSelectedFile] = useState('Employee.ttl');
    const [sidebarOpen, setSidebarOpen] = useState(true);
    const [leftSidebarWidth, setLeftSidebarWidth] = useState(25); // Percentage
    const [rightSidebarOpen, setRightSidebarOpen] = useState(true);
    const [rightSidebarWidth, setRightSidebarWidth] = useState(33); // Percentage
    const [resizingLeft, setResizingLeft] = useState(false);
    const [resizingRight, setResizingRight] = useState(false);
    const [validationResult, setValidationResult] = useState({ conforms: true, report: '', errors: [] });
    const [focusedField, setFocusedField] = useState(null);
    const [currentLang, setCurrentLang] = useState('de');
    const [remoteResolve, setRemoteResolve] = useState(true);


    const [chatOpen, setChatOpen] = useState(false);

    const shapeData = allShapes[activeShapeIdx] || null;

    // Initial load
    useEffect(() => {
        fetch('http://localhost:8000/api/list-examples')
            .then(res => res.json())
            .then(data => setShapeFiles(data.examples || []));

        fetch('http://localhost:8000/api/initial-shape')
            .then(res => res.json())
            .then(data => {
                setShapeTtl(data.ttl);
                generateGui(data.ttl, currentLang);
            });
    }, []);

    // Re-generate GUI when language changes
    useEffect(() => {
        if (shapeTtl) {
            generateGui(shapeTtl, currentLang);
        }
    }, [currentLang]);

    const loadExample = async (filename) => {
        setSelectedFile(filename);
        const res = await fetch(`http://localhost:8000/api/get-example/${filename}`);
        const data = await res.json();
        setShapeTtl(data.ttl);
        generateGui(data.ttl, currentLang);
    };

    const generateGui = async (ttl, lang = currentLang, resolve = remoteResolve) => {
        setIsGenerating(true);
        try {
            const res = await fetch(`http://localhost:8000/api/parse-shape?lang=${lang}&remote_resolve=${resolve}`, {
                method: 'POST',
                headers: { 'Content-Type': 'text/plain' },
                body: ttl
            });
            const data = await res.json();
            if (data.shapes && data.shapes.length > 0) {
                setAllShapes(data.shapes);
                setActiveShapeIdx(0);
                setFormData({}); // Reset form when shape changes
            } else if (data.error) {
                console.error("Shape Error:", data.error);
                setAllShapes([]); // Clear shapes on error
                setActiveShapeIdx(0);
                setFormData({});
            } else {
                setAllShapes([]); // Clear shapes if no shapes or error
                setActiveShapeIdx(0);
                setFormData({});
            }
        } catch (err) {
            console.error("Failed to parse shape:", err);
            setAllShapes([]); // Clear shapes on API call failure
            setActiveShapeIdx(0);
            setFormData({});
        }
        setIsGenerating(false);
    };

    const updateSerialization = useCallback(async () => {
        if (!shapeData) return;

        // Utility to flatten the nested object created by react-hook-form's dot-interpretation
        // This restores the original URIs like http://schema.org/name
        const flattenObject = (obj, prefix = '', res = {}) => {
            for (const key in obj) {
                const value = obj[key];
                const fullKey = prefix ? `${prefix}.${key}` : key;
                if (value !== null && typeof value === 'object' && !Array.isArray(value)) {
                    flattenObject(value, fullKey, res);
                } else {
                    res[fullKey] = value;
                }
            }
            return res;
        };

        const flatData = flattenObject(formData);

        // Collect datatypes from the structure to send to backend (with normalization)
        const datatypes = {};
        const collect = (fields) => {
            fields.forEach(f => {
                if (f.datatype) {
                    const normId = f.id.trim().replace(/\/$/, "");
                    datatypes[normId] = f.datatype;
                }
                if (f.nested) collect(f.nested);
            });
        };
        Object.values(shapeData.structure).forEach(group => collect(group.fields));

        try {
            const res = await fetch('http://localhost:8000/api/serialize', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    data: flatData,
                    format: serialFormat,
                    target_class: shapeData.targetClass,
                    datatypes: datatypes
                })
            });
            const text = await res.json();
            setSerializedOutput(text);

            // Determine which data to use for validation
            let validationData = text;
            if (serialFormat === 'simple' || serialFormat === 'nquads' || serialFormat === 'nt') {
                // Fetch a JSON-LD version for validation
                const ldRes = await fetch('http://localhost:8000/api/serialize', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        data: flatData,
                        format: 'compacted',
                        target_class: shapeData.targetClass,
                        datatypes: datatypes
                    })
                });
                validationData = await ldRes.json();
            }

            // Trigger Validation
            const valRes = await fetch('http://localhost:8000/api/validate', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    data_json: typeof validationData === 'string' ? JSON.parse(validationData) : validationData,
                    shacl_ttl: shapeTtl
                })
            });
            const valData = await valRes.json();
            setValidationResult({
                conforms: !!valData.conforms,
                report: valData.report || '',
                errors: Array.isArray(valData.errors) ? valData.errors : []
            });
        } catch (err) {
            console.error("Serialization/Validation Error:", err);
        }
    }, [formData, serialFormat, shapeData, shapeTtl]);

    useEffect(() => {
        const timer = setTimeout(() => {
            updateSerialization();
        }, 300);
        return () => clearTimeout(timer);
    }, [updateSerialization]);

    // Resizing logic for sidebars
    const startResizingLeft = useCallback((e) => { e.preventDefault(); setResizingLeft(true); }, []);
    const startResizingRight = useCallback((e) => { e.preventDefault(); setResizingRight(true); }, []);
    const stopResizing = useCallback(() => { setResizingLeft(false); setResizingRight(false); }, []);

    const resize = useCallback((e) => {
        if (resizingLeft) {
            const newWidth = (e.clientX / window.innerWidth) * 100;
            if (newWidth > 10 && newWidth < 40) setLeftSidebarWidth(newWidth);
        }
        if (resizingRight) {
            const newWidth = ((window.innerWidth - e.clientX) / window.innerWidth) * 100;
            if (newWidth > 15 && newWidth < 50) setRightSidebarWidth(newWidth);
        }
    }, [resizingLeft, resizingRight]);

    useEffect(() => {
        if (resizingLeft || resizingRight) {
            window.addEventListener('mousemove', resize);
            window.addEventListener('mouseup', stopResizing);
        } else {
            window.removeEventListener('mousemove', resize);
            window.removeEventListener('mouseup', stopResizing);
        }
        return () => {
            window.removeEventListener('mousemove', resize);
            window.removeEventListener('mouseup', stopResizing);
        };
    }, [resizingLeft, resizingRight, resize, stopResizing]);

    // Custom Turtle Highlighting Logic
    const highlightWithPrism = (code) => {
        return Prism.highlight(code, Prism.languages.turtle || Prism.languages.plain, 'turtle');
    };

    return (
        <div className={`min-h-screen bg-slate-950 text-slate-100 font-sans flex overflow-hidden h-screen ${(resizingLeft || resizingRight) ? 'cursor-col-resize select-none' : ''}`}>

            {/* Syntax Styling for the Editor */}
            <style>{`
                .shacl-editor-container .token.prefix-name { color: #818cf8; font-weight: bold; }
                .shacl-editor-container .token.keyword { color: #f472b6; }
                .shacl-editor-container .token.url { color: #2dd4bf; }
                .shacl-editor-container .token.string { color: #fbbf24; }
                .shacl-editor-container .token.function { color: #60a5fa; }
                .shacl-editor-container .token.comment { color: #64748b; font-style: italic; }
                .shacl-editor-container .token.punctuation { color: #94a3b8; }
                
                /* Theme Overrides */
                .theme-matrix .token.prefix-name { color: #34d399; }
                .theme-matrix .token.keyword { color: #10b981; font-weight: 800; }
                .theme-matrix .token.url { color: #059669; }
                .theme-matrix .token.string { color: #a7f3d0; }
                .theme-matrix .token.function { color: #6ee7b7; }
                
                .theme-cyberpunk .token.prefix-name { color: #f472b6; }
                .theme-cyberpunk .token.keyword { color: #818cf8; }
                .theme-cyberpunk .token.url { color: #2dd4bf; }
                .theme-cyberpunk .token.string { color: #fb7185; }
                
                .theme-monokai .token.prefix-name { color: #a6e22e; }
                .theme-monokai .token.keyword { color: #f92672; }
                .theme-monokai .token.url { color: #66d9ef; }
                .theme-monokai .token.string { color: #e6db74; }
            `}</style>

            {/* 1. Left Sidebar (Shape Editor) */}
            <div className="relative flex h-full">
                <motion.div
                    initial={false}
                    animate={{ width: sidebarOpen ? `${leftSidebarWidth}vw` : '0px' }}
                    className="bg-slate-900/50 border-r border-slate-800 flex flex-col overflow-hidden h-full"
                >
                    <div className="p-4 border-b border-slate-800 bg-slate-900/80 flex flex-col gap-4 min-w-[200px]">
                        <div className="flex justify-between items-center">
                            <div className="flex items-center gap-2">
                                <Code2 size={18} className="text-blue-400" />
                                <h2 className="font-bold text-xs uppercase tracking-wider">SHACL Editor</h2>
                            </div>
                            <button
                                onClick={() => generateGui(shapeTtl)}
                                disabled={isGenerating}
                                className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-lg transition-all active:scale-95 disabled:opacity-50"
                            >
                                <RefreshCw size={16} className={isGenerating ? 'animate-spin' : ''} />
                            </button>
                        </div>

                        <div className="flex flex-col gap-1.5">
                            <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                <Database size={10} /> Example Templates
                            </label>
                            <select
                                value={selectedFile}
                                onChange={(e) => loadExample(e.target.value)}
                                className="bg-slate-800 border border-slate-700 rounded-lg text-xs p-2 text-slate-200 outline-none focus:ring-1 focus:ring-blue-500/50"
                            >
                                {shapeFiles.map(file => (
                                    <option key={file} value={file}>{file}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex flex-col gap-1.5 border-t border-slate-800/50 pt-3">
                            <label className="text-[10px] font-bold text-slate-500 uppercase flex items-center gap-1.5">
                                <Palette size={10} /> Editor Theme
                            </label>
                            <select
                                value={editorTheme}
                                onChange={(e) => setEditorTheme(e.target.value)}
                                className="bg-slate-800 border border-slate-700 rounded-lg text-xs p-2 text-slate-200 outline-none focus:ring-1 focus:ring-blue-500/50"
                            >
                                <option value="default">BAMF Default (Blue)</option>
                                <option value="matrix">Matrix Hacker (Green)</option>
                                <option value="cyberpunk">Cyberpunk (Neon)</option>
                                <option value="monokai">Monokai (Dark)</option>
                            </select>
                        </div>

                        <div className="flex items-center gap-3 border-t border-slate-800/50 pt-3 px-1">
                            <div className="relative inline-flex items-center cursor-pointer group" onClick={() => {
                                const newVal = !remoteResolve;
                                setRemoteResolve(newVal);
                                generateGui(shapeTtl, currentLang, newVal);
                            }}>
                                <input type="checkbox" checked={remoteResolve} readOnly className="sr-only" />
                                <div className={`w-8 h-4 bg-slate-700 rounded-full transition-colors ${remoteResolve ? 'bg-blue-600' : ''}`}></div>
                                <div className={`absolute left-0.5 top-0.5 bg-white w-3 h-3 rounded-full transition-transform ${remoteResolve ? 'translate-x-4' : ''}`}></div>
                            </div>
                            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-tighter">Remote Resolve</span>
                        </div>
                    </div>

                    <div className={`flex-1 relative overflow-auto bg-slate-950 shacl-editor-container theme-${editorTheme}`}>
                        <Editor
                            value={shapeTtl}
                            onValueChange={code => setShapeTtl(code)}
                            highlight={code => highlightWithPrism(code)}
                            padding={20}
                            style={{
                                fontFamily: '"Fira Code", "Fira Mono", monospace',
                                fontSize: 13,
                                minHeight: '100%',
                                backgroundColor:
                                    editorTheme === 'matrix' ? '#000' :
                                        editorTheme === 'cyberpunk' ? '#0f172a' :
                                            editorTheme === 'monokai' ? '#272822' : 'transparent',
                                color:
                                    editorTheme === 'default' ? '#93c5fd' :
                                        editorTheme === 'matrix' ? '#10b981' :
                                            editorTheme === 'cyberpunk' ? '#f472b6' : '#f8f8f2'
                            }}
                            className="outline-none"
                        />
                    </div>
                </motion.div>

                {/* Left Drag Handle */}
                {sidebarOpen && (
                    <div
                        onMouseDown={startResizingLeft}
                        className="w-1 bg-slate-800 hover:bg-blue-500 cursor-col-resize transition-colors z-50"
                    />
                )}

                {/* Left Toggle Button */}
                <button
                    onClick={() => setSidebarOpen(!sidebarOpen)}
                    className="absolute z-50 p-1.5 bg-slate-800 border border-slate-700 rounded-full text-slate-400 hover:text-white transition-all shadow-xl top-1/2 -translate-y-1/2"
                    style={{ right: sidebarOpen ? '-14px' : '-20px' }}
                >
                    {sidebarOpen ? <ChevronLeft size={16} /> : <ChevronRight size={16} />}
                </button>
            </div>

            {/* 2. Main Form Area */}
            <div className="flex-1 flex flex-col h-full bg-slate-950 relative overflow-hidden">
                <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-blue-600 via-purple-600 to-indigo-600 z-10" />

                <div className="flex-1 overflow-y-auto p-8 scrollbar-thin scrollbar-thumb-slate-800 scrollbar-track-transparent">
                    <header className="mb-8 flex justify-between items-start">
                        <div>
                            <h1 className="text-3xl font-extrabold bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-500">
                                Dynamic Semantic Web-UI
                            </h1>
                            <p className="text-slate-500 text-sm mt-1">
                                {shapeData ? `Vorschau für Shape: ${shapeData.shapeUri}` : 'Warte auf Shape-Eingabe...'}
                            </p>
                        </div>

                        <div className="flex bg-slate-900/80 border border-slate-800 p-1 rounded-xl shadow-inner">
                            <button
                                onClick={() => setCurrentLang('de')}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${currentLang === 'de' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                DE
                            </button>
                            <button
                                onClick={() => setCurrentLang('en')}
                                className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-all ${currentLang === 'en' ? 'bg-blue-600 text-white shadow-lg' : 'text-slate-500 hover:text-slate-300'}`}
                            >
                                EN
                            </button>
                        </div>
                    </header>

                    {/* Shape Selector if multiple found */}
                    {allShapes.length > 1 && (
                        <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
                            {allShapes.map((s, idx) => (
                                <button
                                    key={s.shapeUri}
                                    onClick={() => { setActiveShapeIdx(idx); setFormData({}); }}
                                    className={`px-4 py-2 rounded-full text-xs font-bold transition-all whitespace-nowrap ${activeShapeIdx === idx
                                        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20'
                                        : 'bg-slate-800 text-slate-400 hover:bg-slate-700'
                                        }`}
                                >
                                    {s.shapeUri.split(/[/|#|>>>]/).pop()}
                                </button>
                            ))}
                        </div>
                    )}

                    <div className="bg-slate-900/40 backdrop-blur-xl border border-slate-800 rounded-3xl p-10 shadow-2xl mb-20">
                        {shapeData ? (
                            <DynamicForm
                                key={shapeData.shapeUri} // Force re-mount on shape change
                                structure={shapeData.structure}
                                onChange={setFormData}
                                onInspect={setInspectItem}
                                onFocus={setFocusedField}
                                shaclErrors={validationResult.errors || []}
                            />
                        ) : (
                            <div className="flex flex-col items-center justify-center py-20 text-slate-600">
                                <Layers size={48} className="mb-4 opacity-20" />
                                <p>Lade Shapes...</p>
                            </div>
                        )}
                    </div>
                </div>

                <ChatInterface
                    isOpen={chatOpen}
                    onToggle={() => setChatOpen(!chatOpen)}
                    onSendMessage={(msg) => console.log("User sent:", msg)}
                />
            </div>

            {/* 3. Output & Context Area */}
            <div className="relative flex h-full">
                {/* Right Drag Handle */}
                {rightSidebarOpen && (
                    <div
                        onMouseDown={startResizingRight}
                        className="w-1 bg-slate-800 hover:bg-blue-500 cursor-col-resize transition-colors z-50"
                    />
                )}

                {/* Right Toggle Button */}
                <button
                    onClick={() => setRightSidebarOpen(!rightSidebarOpen)}
                    className="absolute z-50 p-1.5 bg-slate-800 border border-slate-700 rounded-full text-slate-400 hover:text-white transition-all shadow-xl top-1/2 -translate-y-1/2"
                    style={{ left: rightSidebarOpen ? '-14px' : '-20px' }}
                >
                    {rightSidebarOpen ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>

                <motion.div
                    initial={false}
                    animate={{ width: rightSidebarOpen ? `${rightSidebarWidth}vw` : '0px' }}
                    className="bg-slate-950 flex flex-col h-full overflow-hidden border-l border-slate-800"
                >
                    {/* Serialization Options */}
                    <div className="p-6 border-b border-slate-800 overflow-y-auto max-h-[40%]">
                        <SemanticSidebar
                            targetClass={shapeData?.targetClass}
                            targetClassDescription={shapeData?.targetClassDescription}
                            targetClassDocs={shapeData?.targetClassDocs}
                            shapeDescription={shapeData?.shapeDescription}
                            focusedField={focusedField}
                            currentData={formData}
                        />
                    </div>

                    {/* JSON-LD Output */}
                    <div className="flex-1 flex flex-col overflow-hidden">
                        <div className="p-4 border-b border-slate-800 bg-slate-900/30 flex items-center justify-between">
                            <div className="flex items-center gap-2">
                                <Share2 size={16} className="text-purple-400" />
                                <h3 className="text-xs font-bold uppercase tracking-widest text-slate-400">Result Serialization</h3>
                                <div className={`ml-2 flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[9px] font-black uppercase tracking-tighter ${validationResult.conforms
                                    ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-400'
                                    : 'bg-red-500/10 border-red-500/50 text-red-400'
                                    }`}>
                                    <div className={`w-1 h-1 rounded-full ${validationResult.conforms ? 'bg-emerald-400' : 'bg-red-400 animate-pulse'}`} />
                                    {validationResult.conforms ? 'SHACL: Valid' : 'SHACL: Invalid'}
                                </div>
                            </div>
                            <select
                                value={serialFormat}
                                onChange={(e) => setSerialFormat(e.target.value)}
                                className="bg-slate-800 border border-slate-700 rounded-md text-[10px] px-2 py-1 outline-none text-slate-300"
                            >
                                <option value="simple">Simple JSON (Plain)</option>
                                <option value="compacted">Compacted (JSON-LD)</option>
                                <option value="expanded">Expanded (JSON-LD)</option>
                                <option value="flattened">Flattened (JSON-LD)</option>
                                <option value="framed">Framed (JSON-LD)</option>
                                <option value="nquads">N-Quads</option>
                                <option value="nt">N-Triples</option>
                            </select>
                        </div>
                        <pre className="flex-1 p-6 bg-slate-950 font-mono text-[11px] text-emerald-400/90 overflow-auto">
                            {serializedOutput || '// Fülle das Formular aus...'}
                        </pre>

                        {/* Validation Report (Nur bei Fehlern) */}
                        {!validationResult.conforms && validationResult.report && (
                            <div className="border-t border-red-500/20 bg-red-500/5 p-4 overflow-auto max-h-[30%]">
                                <div className="flex items-center gap-2 mb-2 text-red-400">
                                    <AlertCircle size={14} />
                                    <h4 className="text-[10px] font-black uppercase tracking-widest">SHACL Validation Report</h4>
                                </div>
                                <pre className="text-[10px] text-red-300/80 font-mono whitespace-pre-wrap leading-tight">
                                    {validationResult.report}
                                </pre>

                                {/* Debug Error List */}
                                {validationResult.errors && validationResult.errors.length > 0 && (
                                    <div className="mt-4 pt-4 border-t border-red-500/10">
                                        <p className="text-[9px] font-bold text-red-500/50 uppercase mb-2">Validation Issues:</p>
                                        <ul className="space-y-1">
                                            {validationResult.errors.map((err, i) => (
                                                <li key={i} className="text-[9px] text-red-400/70 font-mono flex gap-2">
                                                    <span className="text-red-500/40">[{err.path?.split('/').pop()}]</span>
                                                    <span>{err.message}</span>
                                                </li>
                                            ))}
                                        </ul>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </motion.div>
            </div>

            <AnimatePresence>
                {inspectItem && (
                    <SemanticInspector
                        item={inspectItem}
                        onClose={() => setInspectItem(null)}
                    />
                )}
            </AnimatePresence>
        </div>
    );
}

export default App;