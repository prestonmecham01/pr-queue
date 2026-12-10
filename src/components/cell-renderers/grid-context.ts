import type { Flag } from "@/data/get-flags";

export type GridContext = {
  now: Date;
  viewerLogin: string;
  flagsByNumber: Map<number, Flag[]>;
  openDetails: (number: number) => void;
};
