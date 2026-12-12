import React from "react";

export default function CategoryCheckboxes({ title, options, selected = [], onChange }) {
  return (
    <fieldset className="rounded-xl border border-neutral-700 p-4">
      <legend className="px-2 font-semibold text-amber-400">{title}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        {options.map(({ slug, label }) => (
          <label key={slug} className="flex cursor-pointer items-center gap-3 rounded-lg bg-neutral-800/70 px-3 py-2 text-sm text-neutral-200 hover:bg-neutral-700">
            <input type="checkbox" checked={selected.includes(slug)} onChange={() => onChange(slug)} className="h-4 w-4 accent-amber-500" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
