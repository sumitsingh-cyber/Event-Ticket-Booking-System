import { Footer } from "./Footer";
import { EventList, EventDetails, ViewToggle } from "./Discovery";
import { Metrics, Occupancy, type ManagedEvent } from "./Metrics";
import { previewCatalog } from "./preview";
const catalogOnly = import.meta.env.CATALOG_ONLY;
import { Landing } from "./Landing";
import { AuthForm } from "./AuthForm";
import { EventFields } from "./EventFields";
import { Checkout } from "./Checkout";
import { Wallet } from "./Wallet";
import { Featured } from "./Featured";
import React, { useState, useEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  Tickets,
  Ticket,
  Compass,
  Heart,
  Search,
  SlidersHorizontal,
  LayoutGrid,
  Music2,
  Palette,
  Cpu,
  Activity,
  Mic,
  Utensils,
  Drama,
  Leaf,
  Layers,
  X,
  Plus,
  Settings2,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import {
  api,
  closed,
  hasStarted,
  date,
  money,
  type Show,
  type Booking,
  type Session,
  type Panel,
} from "./client";
const icons: Record<string, typeof Music2> = {
  All: LayoutGrid,
  Music: Music2,
  Tech: Cpu,
  Art: Palette,
  Sports: Activity,
  Comedy: Mic,
  Food: Utensils,
  Theatre: Drama,
  Wellness: Leaf,
};
const pages = ["Discover", "My bookings", "Saved", "Manage"];
const symbols = [Compass, Ticket, Heart, Settings2];
function App() {
  const [user, setUser] = useState<Session>();
  const [agenda, setAgenda] = useState(false);
  const [page, navigate] = useState(0);
  const [list, setList] = useState<Show[]>([]),
    [catalog, setCatalog] = useState<Show[]>([]);
  const [orders, setOrders] = useState<Booking[]>([]);
  const [query, search] = useState(""),
    [category, choose] = useState("All");
  const [filters, filter] = useState<Record<string, string>>({});
  const checkoutKey = useRef("");
  const [onlyFree, setOnlyFree] = useState(false),
    [onlyAvailable, setOnlyAvailable] = useState(false);
  const [slide, turn] = useState(0);
  const [panel, setPanel] = useState<Panel>();
  const [error, fail] = useState(""),
    [notice, message] = useState("");
  const [busy, lock] = useState(false),
    [loading, load] = useState(true);
  const [tick, refresh] = useState(0),
    [, clock] = useState(0);
  const [selected, select] = useState<Show>(),
    [order, pick] = useState<Booking>();
  const [count, qty] = useState(1);
  const [saved, save] = useState<string[]>(
    JSON.parse(localStorage.saved || "[]"),
  );
  const dialog = useRef<HTMLDialogElement>(null);
  const pending = useRef<Show | "wallet" | undefined>(undefined);
  const active =
    onlyFree ||
    onlyAvailable ||
    category !== "All" ||
    !!query ||
    Object.keys(filters).length > 0;
  function reset() {
    setOnlyFree(false);
    setOnlyAvailable(false);
    choose("All");
    search("");
    filter({});
  }
  function go(i: number, session = user) {
    if (i === 1 && !session) {
      pending.current = "wallet";
      open("Log in");
      return;
    }
    reset();
    navigate(i);
    window.scrollTo(0, 0);
  }
  function open(p: Panel, e?: Show, b?: Booking) {
    fail("");
    if (p === "Book") checkoutKey.current = crypto.randomUUID();
    qty(1);
    select(e);
    pick(b);
    setPanel(p);
  }
  function book(e: Show) {
    if (catalogOnly) {
      message("Booking unavailable in preview");
      return;
    }
    if (!user) pending.current = e;
    open(user ? "Book" : "Log in", e);
  }
  function clearSharedLink() {
    const url = new URL(location.href);
    if (url.searchParams.has("event")) {
      url.searchParams.delete("event");
      history.replaceState(history.state, "", url);
    }
  }
  function close() {
    pending.current = undefined;
    clearSharedLink();
    setPanel(undefined);
    fail("");
  }
  useEffect(() => {
    if (panel) dialog.current?.showModal();
    else dialog.current?.close();
  }, [panel]);
  useEffect(() => {
    if (catalogOnly) return;
    if (sessionStorage.expired) {
      sessionStorage.removeItem("expired");
      open("Log in");
      fail("Your session expired. Please log in again.");
    } else if (sessionStorage.token)
      api<Session>("me")
        .then(setUser)
        .catch((e) => fail(e.message));
    const timer = setInterval(() => clock(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!user) return;
    const timer = setTimeout(
      () => {
        sessionStorage.removeItem("token");
        sessionStorage.expired = "1";
        location.reload();
      },
      Math.max(0, Date.parse(user.expiresAt) - Date.now()),
    );
    return () => clearTimeout(timer);
  }, [user]);
  useEffect(() => {
    if (notice) {
      const t = setTimeout(() => message(""), 3500);
      return () => clearTimeout(t);
    }
  }, [notice]);
  useEffect(() => {
    let live = true;
    const params = new URLSearchParams(filters);
    if (query.trim()) params.set("q", query.trim());
    if (category !== "All") params.set("category", category);
    for (const k of ["from", "to"])
      if (filters[k])
        params.set(
          k,
          new Date(
            filters[k] + (k === "from" ? "T00:00" : "T23:59:59.999"),
          ).toISOString(),
        );
    const handle = setTimeout(
      async () => {
        try {
          load(true);
          if (page === 1) {
            const data = await api<Booking[]>("bookings/me");
            if (live) setOrders(data);
          } else {
            const path =
              page === 3
                ? "events/manage"
                : (user ? "events/search" : "preview") + "?" + params;
            const data = catalogOnly
              ? previewCatalog(params)
              : await api<Show[]>(path);
            if (live) {
              setList(data);
              if (!active && page === 0) {
                setCatalog(data);
                const id = new URLSearchParams(location.search).get("event");
                if (id !== null && !panel && !sessionStorage.expired) {
                  const shared = data.find((e) => e.id === id);
                  if (shared) open("Event details", shared);
                  else message("This event is no longer listed.");
                  clearSharedLink();
                }
              }
            }
          }
        } catch (e) {
          if (live) fail((e as Error).message);
        } finally {
          if (live) load(false);
        }
      },
      query ? 180 : 0,
    );
    return () => {
      live = false;
      clearTimeout(handle);
    };
  }, [user, page, category, query, filters, tick]);
  const featured = [...catalog].sort((a, b) => a.art - b.art).slice(0, 4);
  const hero = featured[slide % featured.length];
  const managed =
    page === 3
      ? list.filter((e): e is ManagedEvent => "booked" in e && "value" in e)
      : [];
  const visible =
    page === 3
      ? managed
      : page === 2
        ? list.filter((e) => saved.includes(e.id))
        : list.filter(
            (e) =>
              (!onlyFree || +e.price === 0) && (!onlyAvailable || !closed(e)),
          );
  const categories = [
    "All",
    ...new Set([
      ...Object.keys(icons).slice(1),
      ...catalog.map((e) => e.category),
    ]),
  ];
  const current = selected!;
  const cutoffReached = () =>
    (panel === "Book" || panel === "Cancel") && hasStarted(current);
  async function submit(ev: React.FormEvent<HTMLFormElement>) {
    ev.preventDefault();
    if (busy || cutoffReached()) return;
    const data = Object.fromEntries(new FormData(ev.currentTarget)) as Record<
      string,
      string
    >;
    lock(true);
    fail("");
    try {
      if (panel === "Sign up" || panel === "Log in") {
        const account = await api<Session>(
          "auth/" + (panel === "Sign up" ? "register" : "login"),
          "POST",
          data,
        );
        sessionStorage.token = account.token;
        setUser(account);
        message(panel === "Sign up" ? "Account created" : "Welcome back");
        if (pending.current === "wallet") {
          go(1, account);
        } else if (pending.current) {
          open("Book", pending.current);
          pending.current = undefined;
          return;
        }
      } else if (panel === "Filters") {
        if (
          (data.from && data.to && data.from > data.to) ||
          (data.minPrice && data.maxPrice && +data.minPrice > +data.maxPrice)
        )
          throw Error("Check your range");
        filter(Object.fromEntries(Object.entries(data).filter(([, v]) => v)));
      } else if (panel === "Account") {
        await api("auth/logout", "POST");
        sessionStorage.removeItem("token");
        location.reload();
        return;
      } else {
        if (panel === "Book") {
          const booking = await api<Booking>(
            "events/" + current.id + "/book",
            "POST",
            {
              tickets: count,
              expectedPrice: current.price,
            },
            checkoutKey.current,
          );
          go(1);
          message(
            booking.status === "CONFIRMED"
              ? "Booking confirmed"
              : "This reservation was already cancelled",
          );
        }
        if (panel === "Cancel") {
          await api("bookings/" + order!.id + "/cancel", "POST");
          message("Booking cancelled");
        }
        if (panel === "Add seats")
          await api("events/" + current.id + "/add-seats", "POST", {
            seats: +data.seats,
          });
        if (panel === "Delete") await api("events/" + current.id, "DELETE");
        if (panel === "Edit" || panel === "New event")
          await api(
            selected ? "events/" + selected.id : "events",
            selected ? "PUT" : "POST",
            {
              ...data,
              price: +data.price,
              art: +data.art,
              startsAt: new Date(data.startsAt).toISOString(),
              ...(selected ? {} : { seats: +data.seats }),
            },
          );
        refresh((t) => t + 1);
      }
      close();
    } catch (e) {
      fail(
        panel === "Book" && e instanceof TypeError
          ? "Connection lost. Retry here with the same quantity or check My bookings."
          : (e as Error).message,
      );
      refresh((t) => t + 1);
    } finally {
      lock(false);
    }
  }
  function favorite(e: Show) {
    const has = saved.includes(e.id);
    return (
      <button
        className={"heart " + (has ? "liked" : "")}
        aria-label={(has ? "Unsave " : "Save ") + e.name}
        onClick={() => {
          const next = has
            ? saved.filter((id) => id !== e.id)
            : [...saved, e.id];
          save(next);
          localStorage.saved = JSON.stringify(next);
        }}
      >
        <Heart fill={has ? "currentColor" : "none"} />
      </button>
    );
  }
  return (
    <>
      <header>
        <div className="wrap flex items-center gap-6">
          <button className="brand" onClick={() => go(0)}>
            <Tickets />
            Gatherly
          </button>
          <nav>
            {pages.map((name, i) =>
              (!catalogOnly || i !== 1) &&
              (i !== 3 || user?.role === "ADMIN") ? (
                <button
                  key={name}
                  className={i === page ? "active" : ""}
                  onClick={() => go(i)}
                >
                  {React.createElement(symbols[i])}
                  {name}
                </button>
              ) : null,
            )}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            {page === 0 && (
              <label className="search">
                <Search />
                <input
                  placeholder="Search events, venues…"
                  type="search"
                  value={query}
                  onChange={(e) => search(e.target.value)}
                />
              </label>
            )}
            {catalogOnly ? (
              <small>Preview</small>
            ) : user ? (
              <button
                className="avatar"
                aria-label="Account"
                onClick={() => open("Account")}
              >
                {(user.fullName || user.email)[0].toUpperCase()}
              </button>
            ) : (
              <>
                <button onClick={() => open("Log in")}>Log in</button>
                <button className="primary" onClick={() => open("Sign up")}>
                  Sign up
                </button>
              </>
            )}
          </div>
        </div>
      </header>
      <main className="wrap">
        {catalogOnly && (
          <p className="mb-4 text-center">
            Sample events · Sign-in and booking are unavailable in this preview.
          </p>
        )}
        {page === 0 && !active && !user && (
          <Landing featured={featured} slide={slide} turn={turn} book={book} />
        )}
        {page === 0 && !active && user && hero && (
          <Featured
            hero={hero}
            featured={featured}
            slide={slide}
            turn={turn}
            book={book}
          />
        )}
        <div id="discover" className="title">
          <h2 tabIndex={-1}>
            {page === 0
              ? "Discover events"
              : page === 3
                ? "Manage events"
                : pages[page]}
          </h2>
          {(page === 0 || page === 2) && (
            <div className="flex gap-2">
              <ViewToggle agenda={agenda} change={setAgenda} />
              {page === 0 && (
                <>
                  <button
                    className="outlineBtn"
                    onClick={() => open("Filters")}
                  >
                    <SlidersHorizontal />
                    Filters{Object.keys(filters).length || ""}
                  </button>
                </>
              )}
            </div>
          )}
          {page === 3 && (
            <button className="primary" onClick={() => open("New event")}>
              <Plus />
              New event
            </button>
          )}
        </div>
        {page === 0 && (
          <div className="chips">
            {categories.map((c) => (
              <button
                key={c}
                className={category === c ? "chosen" : ""}
                onClick={() => choose(c)}
              >
                {React.createElement(icons[c] || Layers)}
                {c}
              </button>
            ))}
          </div>
        )}
        {page === 0 && (
          <div className="shortcuts">
            <button
              aria-pressed={onlyFree}
              onClick={() => setOnlyFree(!onlyFree)}
            >
              Free only
            </button>
            <button
              aria-pressed={onlyAvailable}
              onClick={() => setOnlyAvailable(!onlyAvailable)}
            >
              Available only
            </button>
            {active && <button onClick={reset}>Reset</button>}
            {!loading && (
              <span>
                {visible.length} {visible.length === 1 ? "event" : "events"}
              </span>
            )}
          </div>
        )}
        {error && !panel && <p role="alert">{error}</p>}
        {loading ? (
          <p role="status">Loading…</p>
        ) : page === 1 ? (
          <>
            <Wallet orders={orders} open={open} />
          </>
        ) : (
          <>
            {page === 3 && <Metrics events={managed} />}
            {!visible.length && (
              <div className="empty">
                {page === 2
                  ? "Save events with the heart icon."
                  : "No matching events."}
                <button onClick={() => go(0)}>Explore events</button>
              </div>
            )}
            {page === 3 ? (
              managed.map((e) => (
                <article className="row" key={e.id}>
                  <img src={"/" + e.art + ".webp"} alt="" />
                  <div className="flex-1">
                    <small>
                      {e.code} · {e.category}
                    </small>
                    <h3>{e.name}</h3>
                    <p>
                      {date(e.startsAt)} · {e.venue}
                    </p>
                    <p>
                      {e.seats} seats · {money(e.price)}
                    </p>
                  </div>
                  <Occupancy event={e} />
                  <div className="flex">
                    {(["Add seats", "Edit", "Delete"] as const).map((p) => (
                      <button key={p} onClick={() => open(p, e)}>
                        {p}
                      </button>
                    ))}
                  </div>
                </article>
              ))
            ) : (
              <EventList
                events={visible}
                agenda={agenda}
                favorite={favorite}
                book={book}
                details={(e) => open("Event details", e)}
              />
            )}
          </>
        )}
      </main>
      {page === 0 && !user && !active && (
        <Footer
          saved={() => go(2)}
          wallet={() => go(1)}
          join={() => open("Sign up")}
          browse={(mode) => {
            setOnlyFree(mode === "free");
            setOnlyAvailable(mode === "available");
            requestAnimationFrame(() => {
              const section = document.getElementById("discover");
              section?.querySelector("h2")?.focus({ preventScroll: true });
              section?.scrollIntoView();
            });
          }}
        />
      )}
      {notice && (
        <div className="toast" role="status">
          {notice}
        </div>
      )}
      <dialog ref={dialog} onCancel={close} aria-label={panel}>
        {panel === "Event details" ? (
          <EventDetails
            event={current}
            close={close}
            book={book}
            favorite={favorite}
          />
        ) : panel === "Log in" || panel === "Sign up" ? (
          <AuthForm
            key={panel}
            register={panel === "Sign up"}
            submit={submit}
            busy={busy}
            error={error}
            onClose={close}
            onSwitch={() => open(panel === "Log in" ? "Sign up" : "Log in")}
          />
        ) : (
          panel && (
            <form key={panel} onSubmit={submit}>
              <div className="flex items-center justify-between">
                <h2>
                  {panel === "Book"
                    ? "Get tickets"
                    : panel === "Account"
                      ? "Your account"
                      : panel}
                </h2>
                <button type="button" aria-label="Close" onClick={close}>
                  <X />
                </button>
              </div>
              {panel === "Account" && user && (
                <div>
                  <h3>{user.fullName || user.email}</h3>
                  <p>{user.email}</p>
                  <small>
                    {user.role === "ADMIN" ? "Administrator" : "Customer"}
                  </small>
                </div>
              )}
              <Checkout
                panel={panel}
                current={current}
                count={count}
                qty={qty}
              />
              {panel === "Cancel" && (
                <p>
                  Release {order?.tickets} tickets for {current.name}?
                </p>
              )}
              {panel === "Delete" && <p>Permanently delete {current.name}?</p>}
              {panel === "Filters" && (
                <div className="grid grid-cols-2 gap-3">
                  {["from", "to", "minPrice", "maxPrice"].map((k, i) => (
                    <label key={k}>
                      {["From", "To", "Min price (₹)", "Max price (₹)"][i]}
                      <input
                        type={i < 2 ? "date" : "number"}
                        min={i < 2 ? undefined : 0}
                        step={i < 2 ? 1 : 0.01}
                        name={k}
                        defaultValue={filters[k]}
                      />
                    </label>
                  ))}
                </div>
              )}
              <EventFields panel={panel} selected={selected} />
              {error && <p role="alert">{error}</p>}
              {cutoffReached() && (
                <p role="status">
                  This event has started. Booking and cancellation are closed.
                </p>
              )}
              <button className="primary" disabled={busy || cutoffReached()}>
                {
                  {
                    "Sign up": "Create account",
                    "Log in": "Log in",
                    Book: "Confirm booking",
                    Cancel: "Cancel booking",
                    Edit: "Save event",
                    "New event": "Save event",
                    Delete: "Delete event",
                    Filters: "Apply filters",
                    Account: "Log out",
                    "Add seats": "Add seats",
                  }[panel]
                }
              </button>
            </form>
          )
        )}
      </dialog>
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);
