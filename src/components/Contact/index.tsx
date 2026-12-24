import React, { useState } from "react";
import type { ContactTexts } from "src/constants/interfaces";
import { longestWord } from "src/utils/longestWord";

interface ContactProps {
  email: string;
  texts: ContactTexts;
}

type State = "writing" | "sending" | "sent";

/** A contact form written as a short letter. Messages go to the site's own backend. */
export const Contact = ({ email, texts }: ContactProps) => {
  const [state, setState] = useState<State>("writing");
  const [error, setError] = useState("");
  const [sender, setSender] = useState({ name: "", email: "" });

  const send = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (state === "sending") return;
    const data = Object.fromEntries(new FormData(event.currentTarget)) as Record<string, string>;
    setState("sending");
    setError("");
    try {
      const response = await fetch(process.env.CONTACT_API_URL!, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
        signal: AbortSignal.timeout(20000),
      });
      if (!response.ok) {
        const answer = await response.json().catch(() => null);
        setError(answer?.message ?? "The message was not sent.");
        setState("writing");
        return;
      }
      setSender({ name: data.name, email: data.email });
      setState("sent");
    } catch {
      setError("The server did not answer.");
      setState("writing");
    }
  };

  if (state === "sent") {
    const thanks = texts.thanksText.replace(/\{(name|email)\}/g, (_, key: "name" | "email") => sender[key]);
    return (
      <section className="contact" id="contact">
        <h2 style={longestWord(texts.thanksTitle)}>{texts.thanksTitle}</h2>
        <div role="status">
          <p className="contact-letter">{thanks}</p>
        </div>
        <button className="contact-send" onClick={() => setState("writing")}>
          Write another one
        </button>
      </section>
    );
  }

  return (
    <section className="contact" id="contact">
      <h2 style={longestWord(texts.title)}>{texts.title}</h2>
      <form onSubmit={send}>
        <div className="contact-letter">
          <p>
            Hi Oleg, my name is{" "}
            <input name="name" aria-label="Your name" placeholder="your name" autoComplete="name" maxLength={100} required />{" "}
            and I need
          </p>
          <fieldset>
            <legend>What you need</legend>
            {texts.topics.map((topic, index) => (
              <label key={index}>
                <input type="radio" name="topic" value={topic} defaultChecked={index === 0} />
                <span>{topic}</span>
              </label>
            ))}
          </fieldset>
          <p>
            <label htmlFor="contact-message">Here is what it is about:</label>
          </p>
          <textarea
            id="contact-message"
            name="message"
            placeholder="a few words about your idea"
            rows={2}
            maxLength={5000}
            required
            data-lenis-prevent
          />
          <p>
            You can write me back at{" "}
            <input
              className="contact-email"
              type="email"
              name="email"
              aria-label="Your email"
              placeholder="you@email.com"
              autoComplete="email"
              maxLength={200}
              required
            />
          </p>
        </div>
        {/* Hidden from people; only bots fill it in. */}
        <input className="contact-trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        <div className="contact-end">
          <button className="contact-send" disabled={state === "sending"}>
            {state === "sending" ? "Sending…" : "Send message"}
          </button>
          <p role="alert">
            {error && (
              <>
                {error} You can also write to <a href={`mailto:${email}`}>{email}</a>.
              </>
            )}
          </p>
        </div>
      </form>
    </section>
  );
};
