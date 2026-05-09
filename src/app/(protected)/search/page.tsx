"use client";

import { FormEvent, useEffect, useRef, useState } from "react";
import { Copy, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { motion } from "framer-motion";
import { useCooldown } from "@/hooks/use-cooldown";
import { NormalizedSearchResponse } from "@/types/search";
import { getPlanDisplayText } from "@/lib/plan-display";

export default function SearchPage() {
  const [queryValue, setQueryValue] = useState("");
  const [result, setResult] = useState<NormalizedSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [title, setTitle] = useState("");
  const [theme, setTheme] = useState("#22c55e");
  const [cooldownUntil, setCooldownUntil] = useState(0);
  const [planLabel, setPlanLabel] = useState("");

  const inputRef = useRef<HTMLInputElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const secondsLeft = useCooldown(cooldownUntil);

  /* TITLE ANIMATION */
  useEffect(() => {
    const text = "Smart Lookup";

    let i = 0;
    let direction: "typing" | "deleting" = "typing";

    const interval = setInterval(() => {
      if (direction === "typing") {
        i++;

        if (i >= text.length) {
          direction = "deleting";

          setTimeout(() => {}, 1200);
        }
      } else {
        i--;

        if (i <= 0) {
          direction = "typing";
        }
      }

      setTitle(text.slice(0, i));
    }, direction === "typing" ? 80 : 40);

    return () => clearInterval(interval);
  }, []);

  /* PLAN STATUS */
  useEffect(() => {
    fetch("/api/account/status", { cache: "no-store" })
      .then((r) => r.json())
      .then((json) => {
        if (json.data) {
          setPlanLabel(getPlanDisplayText(json.data));
        }
      })
      .catch(() => {});
  }, []);

  /* MATRIX */
  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;

    const ctx = c.getContext("2d")!;

    let width = window.innerWidth;
    let height = window.innerHeight;

    c.width = width;
    c.height = height;

    const letters = "01";
    const fontSize = 14;
    const columns = width / fontSize;

    const drops: number[] = Array.from({ length: columns }).fill(1) as number[];

    function draw() {
      ctx.fillStyle = "rgba(0,0,0,0.04)";
      ctx.fillRect(0, 0, width, height);

      ctx.fillStyle = theme;
      ctx.font = `${fontSize}px monospace`;

      drops.forEach((y, i) => {
        const text = letters[Math.floor(Math.random() * letters.length)];

        ctx.fillText(text, i * fontSize, y * fontSize);

        if (y * fontSize > height && Math.random() > 0.975) {
          drops[i] = 0;
        }

        drops[i]++;
      });
    }

    const interval = setInterval(draw, 35);

    function resize() {
      width = window.innerWidth;
      height = window.innerHeight;

      c!.width = width;
      c!.height = height;
    }

    window.addEventListener("resize", resize);

    return () => {
      clearInterval(interval);
      window.removeEventListener("resize", resize);
    };
  }, [theme]);

  function normalize(payload: unknown): NormalizedSearchResponse {
    const candidate = payload as
      | NormalizedSearchResponse
      | { data?: NormalizedSearchResponse };

    if (
      candidate &&
      typeof candidate === "object" &&
      "data" in candidate &&
      candidate.data
    ) {
      return candidate.data;
    }

    return candidate as NormalizedSearchResponse;
  }

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (loading) return;

    const value = queryValue.trim();

    if (!value) return;

    try {
      setLoading(true);
      setResult(null);
      setTheme("#22c55e");

      const formData = new FormData();
      formData.set("query", value);

      const response = await fetch("/api/search", {
        method: "POST",
        body: formData,
      });

      const json = await response.json();

      const nextCooldown = Number(
        response.headers.get("x-cooldown-until") || 0,
      );

      if (nextCooldown) {
        setCooldownUntil(nextCooldown);
      }

      const parsed = normalize(json);

      setResult(parsed);

      if (!parsed.success) {
        toast.error(parsed.message || "Search failed");
        return;
      }

      setTheme("#ef4444");
    } catch (error) {
      console.error(error);

      toast.error("Search request failed");

      setResult({
        success: false,
        message: "Provider unavailable",
      });
    } finally {
      setLoading(false);
    }
  }

  function copyText(text: string) {
    navigator.clipboard.writeText(text);

    toast.success("Copied");
  }

  function renderMobileResults() {
    if (!result?.success || result.type !== "mobile") return null;

    return (
      <div className="mt-6 w-full max-w-md space-y-4">
        {result.results.map((item, index) => {
          const text = `
Name: ${item.name || "-"}
Primary: ${item.phone || "-"}
Alternate: ${item.altPhone || "-"}
Operator: ${item.operator || "-"}
Address: ${item.address || "-"}
          `;

          return (
            <motion.div
              key={`${item.phone}-${index}`}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: index * 0.08 }}
              className="
                relative
                rounded-xl
                border
                p-4
                transition-all
                hover:shadow-[0_0_18px_var(--main)]
              "
              style={{
                borderColor: theme,
                background: "rgba(0,0,0,0.45)",
              }}
            >
              <button
                onClick={() => copyText(text)}
                className="
                  absolute
                  right-2
                  top-2
                  rounded
                  p-1
                  hover:bg-white/10
                "
              >
                <Copy className="h-4 w-4" />
              </button>

              {index === 0 ? (
                <p className="mb-2 text-sm text-yellow-400">
                  ⭐ Best Match
                </p>
              ) : null}

              <p>
                <b>Name:</b> {item.name || "-"}
              </p>

              {item.phone ? (
                <p>
                  <b>Primary:</b> {item.phone}
                </p>
              ) : null}

              {item.altPhone ? (
                <p className="text-yellow-400">
                  <b>Alternate:</b> {item.altPhone}
                </p>
              ) : null}

              {item.operator ? (
                <p className="text-cyan-400">
                  <b>Operator:</b> {item.operator}
                </p>
              ) : null}

              {item.fatherName ? (
                <p>
                  <b>Father Name:</b> {item.fatherName}
                </p>
              ) : null}

              {item.id ? (
                <p>
                  <b>ID:</b> {item.id}
                </p>
              ) : null}

              {item.email ? (
                <p>
                  <b>Email:</b> {item.email}
                </p>
              ) : null}

              <p className="mt-2 text-sm text-gray-400">
                {item.address || "-"}
              </p>
            </motion.div>
          );
        })}
      </div>
    );
  }

  function renderRationResults() {
    if (!result?.success || result.type !== "ration") return null;

    return (
      <div className="mt-6 w-full max-w-md space-y-4">
        <div
          className="rounded-xl border p-4"
          style={{
            borderColor: theme,
            background: "rgba(0,0,0,0.45)",
          }}
        >
          <p>
            <b>Card Type:</b> {result.cardInfo.cardType}
          </p>

          <p>
            <b>District:</b> {result.cardInfo.district}
          </p>

          <p>
            <b>Scheme:</b> {result.cardInfo.scheme}
          </p>

          <p className="mt-2 text-sm text-gray-400">
            {result.cardInfo.address}
          </p>
        </div>

        {result.members.map((member, index) => (
          <motion.div
            key={`${member.memberId}-${index}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.08 }}
            className="rounded-xl border p-4"
            style={{
              borderColor: theme,
              background: "rgba(0,0,0,0.45)",
            }}
          >
            <p>
              <b>Name:</b> {member.memberName}
            </p>

            <p>
              <b>Gender:</b> {member.gender}
            </p>

            <p>
              <b>Relationship:</b> {member.relationship}
            </p>

            <p className="mt-2 text-sm text-gray-400">
              {member.uidMasked}
            </p>
          </motion.div>
        ))}
      </div>
    );
  }

  return (
    <div
      className="
        min-h-screen
        overflow-hidden
        bg-black
        px-4
        py-10
        text-green-300
      "
      style={
        {
          "--main": theme,
        } as React.CSSProperties
      }
    >
      <canvas
        ref={canvasRef}
        className="fixed inset-0 z-0 opacity-35"
      />

      <div className="relative z-10 flex flex-col items-center">
        {/* PLAN PILL */}
        {planLabel ? (
          <div className="mb-4 flex w-full max-w-md justify-end">
            <div className="inline-flex items-center gap-1 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 font-mono text-[11px] uppercase tracking-[0.12em] text-primary">
              <ShieldCheck className="h-3.5 w-3.5" />
              {planLabel}
            </div>
          </div>
        ) : null}

        {/* TITLE */}
        <h1 className="mb-6 h-[40px] font-mono text-3xl">
          {title}
          <span className="animate-pulse">|</span>
        </h1>

        {/* SEARCH */}
        <div
          className="
            w-full
            max-w-md
            rounded-xl
            border
            p-5
          "
          style={{
            borderColor: theme,
            background: "rgba(0,0,0,0.45)",
          }}
        >
          <form onSubmit={onSubmit}>
            <div className="flex gap-2">
              <input
                ref={inputRef}
                type="text"
                value={queryValue}
                onChange={(e) => setQueryValue(e.target.value)}
                placeholder="ENTER 10-DIGIT MOBILE / AADHAAR"
                className="
                  w-full
                  rounded-lg
                  border
                  bg-black
                  px-4
                  py-3
                  outline-none
                "
                style={{
                  borderColor: theme,
                }}
              />

              <button
                type="submit"
                disabled={loading || secondsLeft > 0}
                className="
                  rounded-lg
                  border
                  px-5
                  py-3
                  font-semibold
                  transition-all
                  hover:shadow-[0_0_12px_var(--main)]
                "
                style={{
                  borderColor: theme,
                  background: `linear-gradient(135deg, ${theme}, #000)`,
                }}
              >
                {loading
                  ? "..."
                  : secondsLeft > 0
                    ? `${secondsLeft}s`
                    : "Go"}
              </button>
            </div>

            {/* LOADING */}
            {loading ? (
              <div className="mt-4 text-center font-mono">
                &gt; scanning database...
              </div>
            ) : null}

            {/* ERROR */}
            {result && !result.success ? (
              <div className="mt-4 text-center text-red-400">
                {result.message}
              </div>
            ) : null}
          </form>
        </div>

        {/* COPY ALL */}
        {result?.success ? (
          <div className="mt-4 flex w-full max-w-md justify-end">
            <button
              onClick={() =>
                copyText(JSON.stringify(result, null, 2))
              }
              className="rounded p-2 hover:bg-white/10"
            >
              <Copy className="h-5 w-5" />
            </button>
          </div>
        ) : null}

        {/* RESULTS */}
        {renderMobileResults()}
        {renderRationResults()}
      </div>
    </div>
  );
}