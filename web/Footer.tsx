import React from "react";
import { ArrowUp, ArrowUpRight, Plus, Tickets } from "lucide-react";
import "./Footer.css";

function Bengaluru() {
  return (
    <svg
      className="skyline"
      aria-hidden="true"
      viewBox="0 0 300 88"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <circle cx="207" cy="42" r="27" fill="#ffe1c6" stroke="none" />
      <path
        d="M3 83H297M15 83V62H31V83M23 62V55M48 83V44H65V83M53 44V38H60V44M242 83V48H257V83M246 48V42H253V48M266 83V60H284V83"
        opacity=".5"
      />
      <path
        d="M133 45V36Q133 23 150 17Q167 23 167 36V45M150 17V7M150 8h12l-3 3 3 3h-12M131 36H169M124 54V46H176V54M120 58L150 43L180 58Z"
        fill="#f4f0ff"
      />
      <path d="M122 62h56M124 80h52M120 83h60M139 37v6m7-6v5m8-5v5m7-5v6" />
      {[0, 1, 2, 3, 4, 5, 6].map((n) => (
        <path key={n} d={`M${129 + n * 7} 63v16`} strokeWidth="3" />
      ))}
      {[false, true].map((right) => (
        <g
          key={String(right)}
          transform={right ? "translate(300 0) scale(-1 1)" : undefined}
        >
          <path d="M76 83V55H118V83M74 60H118M76 77H118M80 54V47H98V54M78 47H100M81 47Q81 39 89 37Q97 39 97 47M89 37V33" />
          {[0, 1, 2, 3, 4].map((n) => (
            <path key={n} d={`M${82 + n * 7} 65v7`} strokeWidth="2.5" />
          ))}
          {[36, 64].map((x) => (
            <g key={x} transform={`translate(${x} 83)`}>
              <path
                fill="#e7defe"
                d="M0-9C-12-9-14-20-8-25C-8-37 8-37 8-25C14-20 12-9 0-9Z"
              />
              <path d="M0 0V-23M0-15L-5-20" />
            </g>
          ))}
        </g>
      ))}
      <path d="M27 33q5-1 8 4q2-5 8-5M55 21q4 0 6 3q2-4 6-4M236 21q5 0 8 4q3-5 8-5" />
    </svg>
  );
}
type Props = {
  browse: (filter: "all" | "free" | "available") => void;
  saved: () => void;
  wallet: () => void;
  join: () => void;
};
export function Footer({ browse, saved, wallet, join }: Props) {
  const preview = import.meta.env.CATALOG_ONLY;
  return (
    <footer className="siteFooter">
      <div className="wrap">
        <div className="footerGrid">
          <div className="footerIdentity">
            <div className="brand">
              <Tickets />
              Gatherly
            </div>
            <p>Find your people in Bengaluru.</p>
            <Bengaluru />
          </div>
          <section>
            <h3>Explore</h3>
            <button onClick={() => browse("all")}>All events</button>
            <button onClick={() => browse("free")}>Free events</button>
            <button onClick={() => browse("available")}>Seats available</button>
          </section>
          <section>
            <h3>Your plans</h3>
            <button onClick={saved}>Saved events</button>
            {!preview && (
              <>
                <button onClick={wallet}>Ticket wallet</button>
                <button onClick={join}>Join Gatherly</button>
              </>
            )}
          </section>
          <section className="footerHelp">
            <h3>Event help</h3>
            {[
              [
                "Where are my tickets?",
                "Sign in and open My bookings to print a ticket or add an upcoming event to your calendar.",
              ],
              [
                "Can I cancel a booking?",
                "Open My bookings and choose Cancel before the event starts. This releases all tickets in that booking.",
              ],
              [
                "How do I share an event?",
                "Select the event photo or title in the event list, then choose Copy link.",
              ],
            ].map(([question, answer]) => (
              <details key={question}>
                <summary>
                  {question}
                  <Plus aria-hidden="true" />
                </summary>
                <p>{answer}</p>
              </details>
            ))}
          </section>
        </div>
        <div className="footerBase">
          <span>&copy; {new Date().getFullYear()} Gatherly</span>
          <a
            href="https://github.com/sumitsingh-cyber/Event-Ticket-Booking-System"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub
            <ArrowUpRight aria-hidden="true" />
          </a>
          <button
            onClick={() => {
              document
                .querySelector<HTMLButtonElement>("header .brand")
                ?.focus({ preventScroll: true });
              window.scrollTo(0, 0);
            }}
          >
            Back to top <ArrowUp />
          </button>
        </div>
      </div>
    </footer>
  );
}
