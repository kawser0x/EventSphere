import { eventCategories } from "@/features/events/catalog";
import type { OrganizerCategory } from "./application";

export function OrganizerCategoryFields({ id, selected, onChange, error }: {
  id: string;
  selected: OrganizerCategory[];
  onChange: (categories: OrganizerCategory[]) => void;
  error?: string;
}) {
  return (
    <fieldset className="min-w-0 sm:col-span-2" aria-invalid={error ? true : undefined}
      aria-describedby={`${id}-help${error ? ` ${id}-error` : ""}`}>
      <legend className="text-sm font-medium">Event categories</legend>
      <p id={`${id}-help`} className="mt-1 text-xs text-moss">Select all the types of events you organize.</p>
      <div className="mt-2 grid grid-cols-2 gap-2 lg:grid-cols-3">
        {eventCategories.map(({ id: category, name }) => (
          <label key={category} className="flex min-w-0 cursor-pointer items-center gap-2 rounded-lg border border-line bg-cream px-2.5 py-2 text-sm hover:border-sage has-checked:border-forest/50 has-checked:bg-cream-shade">
            <input type="checkbox" name="category_specializations[]" value={category} checked={selected.includes(category)}
              onChange={(event) => {
                const choices = new Set(selected);
                if (event.target.checked) choices.add(category);
                else choices.delete(category);
                onChange(eventCategories.map(({ id }) => id).filter((value) => choices.has(value)));
              }} className="size-4 shrink-0 accent-forest" />
            <span className="min-w-0 wrap-anywhere">{name}</span>
          </label>
        ))}
      </div>
      {error && <p id={`${id}-error`} className="mt-2 text-sm text-danger">{error}</p>}
    </fieldset>
  );
}
