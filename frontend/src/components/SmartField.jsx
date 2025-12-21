import React from 'react';
import { AlertCircle, HelpCircle, Database } from 'lucide-react';

export default function SmartField({ field, register, watch, errors, prefix, onInspect, onFocus, parentField = null, shaclErrors = [] }) {
    const fieldName = prefix ? `${prefix}>>>${field.id}` : field.id;

    const isVisible = (() => {
        if (!field.visibleIf) return true;
        const dependencyName = prefix ? `${prefix}>>>${field.visibleIf.field}` : field.visibleIf.field;
        const watchedValue = watch(dependencyName);
        return String(watchedValue) === String(field.visibleIf.value);
    })();

    if (!isVisible) return null;

    // Finde spezifische SHACL-Fehlermeldungen für dieses Feld (Normalisierte Pfade)
    const remoteErrors = (shaclErrors || []).filter(err => {
        if (!err.path || !field.id) return false;
        const normalize = (s) => s.trim().replace(/\/$/, "");
        return normalize(err.path) === normalize(field.id);
    });

    const handleFocus = () => {
        if (onFocus) {
            onFocus({
                ...field,
                parentShape: parentField?.nodeShape
            });
        }
    };

    if (field.type === 'group') {
        return (
            <div className="col-span-full mt-2 mb-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
                <div className="ml-0 md:ml-6 pl-8 border-l-2 border-slate-800/50 group/group relative py-4">
                    <div className="flex items-center gap-4 mb-8">
                        <div className="px-3 py-1 bg-slate-800 border border-slate-700 rounded-md">
                            <h4 className="text-[10px] font-black text-blue-400 uppercase tracking-[0.3em]">{field.name}</h4>
                        </div>
                        <div className="h-px flex-1 bg-gradient-to-r from-slate-800 to-transparent" />
                        <button
                            type="button"
                            onClick={() => onInspect(field)}
                            className="p-1 px-2 hover:bg-blue-500/10 rounded-md text-blue-400/50 transition-all active:scale-95 flex items-center gap-2 text-[10px] font-bold"
                        >
                            <HelpCircle size={12} /> INFO
                        </button>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-8">
                        {field.nested?.map(nestedField => (
                            <SmartField
                                key={nestedField.id}
                                field={nestedField}
                                register={register}
                                watch={watch}
                                errors={errors}
                                prefix={fieldName}
                                onInspect={onInspect}
                                onFocus={onFocus}
                                parentField={field}
                                shaclErrors={shaclErrors}
                            />
                        ))}
                    </div>
                </div>
            </div>
        );
    }


    const colSpanClass = field.colSpan === 2 ? 'md:col-span-2' : field.colSpan === 3 ? 'md:col-span-3' : '';

    return (
        <div className={`group/field relative flex flex-col ${colSpanClass}`}>
            <div className="flex items-center justify-between mb-2 px-1">
                <div className="flex items-center gap-2">
                    <label htmlFor={fieldName} className="text-[13px] font-bold text-slate-400 group-focus-within/field:text-blue-400 transition-colors">
                        {field.name}
                        {field.required && <span className="text-blue-500 ml-1 font-black">*</span>}
                    </label>
                    <button
                        type="button"
                        onClick={() => onInspect(field)}
                        className="opacity-0 group-hover/field:opacity-100 p-1 hover:bg-slate-800 rounded text-slate-500 transition-all active:scale-90"
                    >
                        <HelpCircle size={12} />
                    </button>
                </div>

                {field.description && (
                    <div className="group/tooltip relative">
                        <AlertCircle size={12} className="text-slate-700 hover:text-slate-500 cursor-help transition-colors" />
                        <div className="absolute right-0 bottom-full mb-2 w-56 bg-slate-800 border border-slate-700 text-[10px] leading-relaxed text-slate-300 p-3 rounded-xl hidden group-hover/tooltip:block z-50 shadow-2xl backdrop-blur-md">
                            {field.description}
                        </div>
                    </div>
                )}
            </div>

            <div className="relative">
                {field.inputType === 'checkbox' ? (
                    <div className="flex items-center h-[54px] px-4 bg-slate-900/30 border border-slate-800/50 rounded-2xl">
                        <input
                            type="checkbox"
                            id={fieldName}
                            {...register(fieldName)}
                            onFocus={handleFocus}
                            className="w-5 h-5 rounded-lg border-slate-700 bg-slate-800 text-blue-600 focus:ring-blue-500/20 transition-all cursor-pointer"
                        />
                        <span className="ml-3 text-slate-500 text-sm font-medium">Aktivieren</span>
                    </div>
                ) : field.inputType === 'textarea' ? (
                    <textarea
                        id={fieldName}
                        {...register(fieldName, {
                            required: field.required,
                            pattern: field.pattern ? new RegExp(field.pattern) : undefined
                        })}
                        onFocus={handleFocus}
                        placeholder={field.description || "Inhalt eingeben..."}
                        rows={3}
                        className={`w-full bg-slate-900/50 border ${errors[fieldName] || remoteErrors.length > 0 ? 'border-red-500/50' : 'border-slate-800'} rounded-2xl p-4 text-white placeholder-slate-700 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all outline-none resize-none`}
                    />
                ) : (
                    <div className="relative group">
                        <input
                            id={fieldName}
                            type={
                                field.inputType === 'date' ? 'date' :
                                    field.datatype?.includes('integer') ? 'number' :
                                        'text'
                            }
                            {...register(fieldName, {
                                required: field.required,
                                pattern: field.pattern ? new RegExp(field.pattern) : undefined
                            })}
                            onFocus={handleFocus}
                            className={`w-full h-[54px] bg-slate-900/50 border ${errors[fieldName] || remoteErrors.length > 0 ? 'border-red-500/50' : 'border-slate-800'} rounded-2xl px-4 text-white placeholder-slate-500/50 focus:border-blue-500/50 focus:ring-1 focus:ring-blue-500/20 transition-all outline-none`}
                            placeholder={
                                field.datatype?.includes('date') ? 'z.B. 2024-12-31' :
                                    field.datatype?.includes('integer') ? 'z.B. 42' :
                                        field.datatype?.includes('decimal') ? 'z.B. 3.14' :
                                            'Eingabe...'
                            }
                        />
                        {field.datatype && field.inputType !== 'checkbox' && (
                            <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none opacity-40 group-focus-within:opacity-100 transition-opacity">
                                <span className="text-[8px] font-black text-blue-400/70 border border-blue-500/30 px-1.5 py-0.5 rounded-md bg-blue-500/5">
                                    {field.datatype.split('#').pop() || field.datatype.split('/').pop()}
                                </span>
                            </div>
                        )}
                    </div>
                )}
            </div>

            {/* Format-Hinweis & Fehleranzeige */}
            <div className="flex flex-col gap-1 mt-2 px-1">
                {field.datatype && field.inputType !== 'checkbox' && (
                    <p className="text-[9px] text-slate-500 font-medium italic mb-1">
                        Format: {
                            field.datatype.includes('date') ? 'ISO-Datum (JJJJ-MM-TT)' :
                                field.datatype.includes('integer') ? 'Ganzzahl' :
                                    field.datatype.includes('decimal') ? 'Dezimalzahl (z.B. 10.5)' :
                                        'Text'
                        }
                    </p>
                )}
                {errors[fieldName] && (
                    <p className="text-[10px] font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5 animate-in fade-in slide-in-from-top-1">
                        <AlertCircle size={10} /> Format ungültig
                    </p>
                )}
                {remoteErrors.map((err, i) => (
                    <p key={i} className="text-[10px] font-medium text-amber-400 flex items-center gap-1.5 animate-in fade-in slide-in-from-top-1 bg-amber-500/10 p-1.5 rounded-lg border border-amber-500/30">
                        <Database size={10} /> {err.message}
                    </p>
                ))}
            </div>
        </div>
    );
}