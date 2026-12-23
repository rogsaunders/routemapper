import React, { useState } from "react";
import { redirectToCheckout } from "../lib/checkout";
import { STRIPE_PRICES } from "../lib/stripePrices";

// The body of the upgrade panel. Asks what RouteMapper will be used for, shows
// only the plans licensed for that use, and needs the Terms accepted before
// payment. Wording must match the pricing section and Terms on the website
// (website/index.html, website/terms.html).

export const TERMS_URL = "https://routemapper.net/terms.html";

const PLANS = {
  solo_monthly: {
    name: "Personal",
    price: "A$9.99 / month",
    note: "Unlimited stages. Your own trips with family and friends only.",
  },
  event_pass: {
    name: "Event Pass",
    price: "A$39 one-off",
    note: "Unlimited stages for one named event. 60 days from activation.",
  },
  pro_monthly: {
    name: "Pro Monthly",
    price: "A$29.99 / month",
    note: "Unlimited stages. Licensed for events, tours and client work.",
  },
  pro_yearly: {
    name: "Pro Yearly",
    price: "A$249 / year",
    note: "The same as Pro Monthly, and saves over A$110 a year.",
  },
};

const USES = [
  {
    id: "personal",
    label: "My own trips",
    detail: "Just me, my household, or friends travelling with me",
    plans: ["solo_monthly"],
  },
  {
    id: "single_event",
    label: "One event",
    detail: "A rally, fundraiser, club event, competition or training day",
    plans: ["event_pass", "pro_monthly", "pro_yearly"],
  },
  {
    id: "commercial",
    label: "Several events, tours or client work",
    detail: "Including paid or voluntary work for an organisation",
    plans: ["pro_monthly", "pro_yearly"],
  },
];

export default function PlanPicker({ session, onClose }) {
  const [useId, setUseId] = useState(null);
  const [accepted, setAccepted] = useState(false);
  const use = USES.find((u) => u.id === useId);

  function choose(planType) {
    onClose();
    redirectToCheckout(STRIPE_PRICES[planType], planType, session, {
      declaredUse: useId,
      termsAccepted: accepted,
    }).catch((e) => alert(e.message));
  }

  return (
    <div className="flex flex-col gap-3">
      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-semibold text-gray-900 mb-2">
          What will you use RouteMapper for?
        </legend>
        {USES.map((u) => (
          <label
            key={u.id}
            className={`flex items-start gap-3 border rounded-xl p-3 cursor-pointer transition ${
              useId === u.id
                ? "border-green-700 bg-green-50"
                : "hover:bg-gray-50"
            }`}
          >
            <input
              type="radio"
              name="rm-plan-use"
              className="mt-1"
              checked={useId === u.id}
              onChange={() => {
                setUseId(u.id);
                setAccepted(false);
              }}
            />
            <span>
              <span className="block text-sm font-medium text-gray-900">
                {u.label}
              </span>
              <span className="block text-xs text-gray-600">{u.detail}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {use && (
        <>
          <p className="text-xs text-gray-600">
            If a route is for an event, tour or client, you need an Event Pass
            or Pro from the first survey drive, even if you finish the roadbook
            in another tool.
          </p>
          <label className="flex items-start gap-3 text-sm text-gray-800 cursor-pointer">
            <input
              type="checkbox"
              className="mt-1"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
            />
            <span>
              My answer above is correct, and I agree to the{" "}
              <a
                href={TERMS_URL}
                target="_blank"
                rel="noreferrer"
                className="underline text-green-800"
              >
                Terms of Use
              </a>
              .
            </span>
          </label>
          <div className="flex flex-col gap-2">
            {use.plans.map((id) => (
              <button
                key={id}
                type="button"
                disabled={!accepted}
                onClick={() => choose(id)}
                className="w-full text-left border rounded-xl p-3 hover:bg-gray-50 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span className="flex justify-between gap-2 text-sm font-semibold text-gray-900">
                  <span>{PLANS[id].name}</span>
                  <span>{PLANS[id].price}</span>
                </span>
                <span className="block text-xs text-gray-600 mt-0.5">
                  {PLANS[id].note}
                </span>
              </button>
            ))}
          </div>
          {!accepted && (
            <p className="text-xs text-gray-600">
              Tick the box to choose a plan.
            </p>
          )}
        </>
      )}
    </div>
  );
}
