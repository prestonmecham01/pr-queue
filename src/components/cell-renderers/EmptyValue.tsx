import { EMPTY } from "./lookups";

export function EmptyValue() {
  return (
    <>
      <span aria-hidden="true">{EMPTY}</span>
      <span className="sr-only">None</span>
    </>
  );
}
