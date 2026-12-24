import React, { useState } from "react";

const QUERIES = {
  "All projects": `{
  projects {
    title
    slug
  }
}`,
  "One project": `{
  project(slug: "aqrm") {
    title
    websiteUrl
    projectLogo { url width height }
  }
}`,
};

type QueryName = keyof typeof QUERIES;
type Answer = { text: string; note: string };

/** Sends a real request to the site's own backend. */
export const ApiRequest = () => {
  const [name, setName] = useState<QueryName>("All projects");
  const [answer, setAnswer] = useState<Answer | null>(null);
  const [loading, setLoading] = useState(false);

  const choose = (next: QueryName) => {
    setName(next);
    setAnswer(null);
  };

  const run = async () => {
    setLoading(true);
    const started = performance.now();
    try {
      const response = await fetch(process.env.CONTENT_API_URL!, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: QUERIES[name] }),
        signal: AbortSignal.timeout(15000),
      });
      const { data, errors } = await response.json();
      const text = JSON.stringify(data ?? { errors }, null, 2);
      const time = Math.round(performance.now() - started);
      setAnswer({ text, note: `${response.status} in ${time} ms` });
    } catch {
      setAnswer({ text: "The server did not answer. Please try again.", note: "No answer" });
    }
    setLoading(false);
  };

  return (
    <div className="hood-tile hood-api">
      <h3>Ask the server</h3>
      <p>
        Content comes from a backend in Node.js with a GraphQL API and an admin panel. This is a real
        request to it.
      </p>
      <div className="hood-api-queries">
        {(Object.keys(QUERIES) as QueryName[]).map((key) => (
          <button key={key} aria-pressed={key === name} disabled={loading} onClick={() => choose(key)}>
            {key}
          </button>
        ))}
      </div>
      <div className="hood-api-code">
        <pre>{QUERIES[name]}</pre>
        <pre className="hood-api-answer" tabIndex={0} aria-label="Answer" aria-live="polite" data-lenis-prevent>
          {loading ? "Waiting for the server…" : (answer?.text ?? "The answer appears here.")}
        </pre>
      </div>
      <div className="hood-action">
        <button onClick={run} disabled={loading}>
          Send request
        </button>
        <p>{answer?.note}</p>
      </div>
    </div>
  );
};
