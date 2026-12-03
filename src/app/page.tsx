import { PullRequestsSection } from "./pull-requests-section";

export default function Home() {
  return (
    <main className="flex min-h-screen w-full flex-col gap-4 p-8">
      <h1 className="text-3xl font-semibold">PR Queue</h1>
      <p>
        Client-side pull request management tool. Work in progress.
      </p>
      <PullRequestsSection />
    </main>
  );
}
