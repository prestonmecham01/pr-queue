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
      <legend className="mb-1 font-semibold">Show</legend>
      {options.map(({ value, label }) => (
        <label
          key={value}
          className="flex cursor-pointer items-center gap-2 rounded border border-gray-500 bg-gray-50 px-3 py-1 text-gray-900 tabular-nums has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2"
        >
          <input
            type="radio"
            className="cursor-pointer"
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
