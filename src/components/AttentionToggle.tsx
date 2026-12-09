"use client";

export type View = "attention" | "all";

const countFormat = new Intl.NumberFormat("en");

type Props = {
  view: View;
  onChange: (view: View) => void;
  attentionCount: number;
  allCount: number;
};

export function AttentionToggle({ view, onChange, attentionCount, allCount }: Props) {
  const options: { value: View; label: string }[] = [
    { value: "attention", label: `Needs attention (${countFormat.format(attentionCount)})` },
    { value: "all", label: `All (${countFormat.format(allCount)})` },
  ];

  return (
    <fieldset className="flex flex-wrap items-center gap-3">
      <legend className="mb-1 font-semibold">
        Show ({countFormat.format(view === "attention" ? attentionCount : allCount)} PRs)
      </legend>
      {options.map(({ value, label }) => (
        <label
          key={value}
          className={`flex items-center gap-2 rounded border px-3 py-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 ${
            view === value ? "border-2 font-semibold" : ""
          }`}
        >
          <input
            type="radio"
            name="view"
            value={value}
            checked={view === value}
            onChange={() => onChange(value)}
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
