import React from 'react';
import SmartField from './SmartField';

import { useForm } from 'react-hook-form';

const GroupRenderer = ({ label, fields, register, watch, errors, prefix = "", onInspect, onFocus, numCols = 1, shaclErrors }) => {
    // Dynamische Grid-Klasse basierend auf der Shape-Definition
    const gridClass = numCols === 2 ? 'md:grid-cols-2' : numCols === 3 ? 'md:grid-cols-3' : 'grid-cols-1';

    return (
        <div className="mb-16 animate-in fade-in slide-in-from-bottom-4 duration-1000 last:mb-0">
            <div className="flex items-center gap-4 mb-8">
                <h3 className="text-xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-blue-300 to-slate-100 tracking-tight">
                    {label}
                </h3>
                <div className="h-px flex-1 bg-gradient-to-r from-slate-800 via-slate-800 to-transparent" />
            </div>
            <div className={`grid ${gridClass} gap-x-12 gap-y-8`}>
                {fields.map((field) => (
                    <SmartField
                        key={field.id}
                        field={field}
                        register={register}
                        watch={watch}
                        errors={errors}
                        prefix={prefix}
                        onInspect={onInspect}
                        onFocus={onFocus}
                        shaclErrors={shaclErrors}
                    />
                ))}
            </div>
        </div>
    );
};

export default function DynamicForm({ structure, onChange, onInspect, onFocus, shaclErrors }) {
    const { register, watch, formState: { errors } } = useForm();

    // Live update the parent
    React.useEffect(() => {
        const subscription = watch((value) => onChange(value));
        return () => subscription.unsubscribe();
    }, [watch, onChange]);

    return (
        <form onSubmit={(e) => e.preventDefault()} className="space-y-4">
            {Object.entries(structure).map(([key, group]) => (
                <GroupRenderer
                    key={key}
                    label={group.label}
                    fields={group.fields}
                    numCols={group.numCols}
                    register={register}
                    watch={watch}
                    errors={errors}
                    onInspect={onInspect}
                    onFocus={onFocus}
                    shaclErrors={shaclErrors}
                />
            ))}
        </form>
    );
}