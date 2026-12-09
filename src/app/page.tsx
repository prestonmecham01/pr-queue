import { PullRequestsSection } from "./pull-requests-section";

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col gap-4 p-8">
      <div className="flex flex-wrap items-baseline gap-x-3">
        <h1 className="text-3xl font-semibold">PR Queue</h1>
        <span aria-hidden="true" className="self-stretch border-l" />
        <p className="text-3xl">
          Client-side pull request management tool. Work in progress.
        </p>
      </div>
      <PullRequestsSection />
    </main>
  );
}
