"use client";

import { useId } from "react";

const CHEVRON_SVG =
  "<svg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'><path d='M2 4l4 4 4-4' fill='none' stroke='#111827' stroke-width='2'/></svg>";
const CHEVRON_STYLE = {
  backgroundImage: `url("data:image/svg+xml,${encodeURIComponent(CHEVRON_SVG)}")`,
  backgroundRepeat: "no-repeat",
  backgroundPosition: "right 12px center",
  backgroundSize: "12px 12px",
};
const SELECT_CLASSES =
  "cursor-pointer appearance-none rounded border border-gray-500 bg-gray-50 py-1 pl-3 pr-9 text-gray-900";

type Viewer = { login: string; scenario: string };

type Props = {
  viewers: Viewer[];
  value: string;
  onChange: (login: string) => void;
};

export function ViewerSelect({ viewers, value, onChange }: Props) {
  const id = useId();

  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="font-semibold">
        Viewing as
      </label>
      <select
        id={id}
        className={SELECT_CLASSES}
        style={CHEVRON_STYLE}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      >
        {viewers.map(({ login, scenario }) => (
          <option key={login} value={login}>
            {login} ({scenario})
          </option>
        ))}
      </select>
    </div>
  );
}
