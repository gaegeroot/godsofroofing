/* Gods of Roofing — site interactions */
(() => {
    "use strict";

    /* ---------- Nav: border on scroll ---------- */
    const nav = document.querySelector(".nav");
    const onScroll = () => nav.classList.toggle("is-scrolled", window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    /* ---------- Mobile menu ---------- */
    const toggle = document.querySelector(".nav-toggle");
    const menu = document.getElementById("nav-menu");

    const setMenu = (open) => {
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
        document.body.classList.toggle("menu-open", open);
    };

    toggle.addEventListener("click", () => setMenu(toggle.getAttribute("aria-expanded") !== "true"));
    menu.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
    document.addEventListener("keydown", (e) => {
        if (e.key === "Escape" && document.body.classList.contains("menu-open")) {
            setMenu(false);
            toggle.focus();
        }
    });
    window.matchMedia("(min-width: 901px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

    /* ---------- Tabs (with arrow-key support) ---------- */
    document.querySelectorAll("[data-tabs]").forEach((root) => {
        const tabs = Array.from(root.querySelectorAll('[role="tab"]'));

        const select = (tab, focus) => {
            tabs.forEach((t) => {
                const on = t === tab;
                t.setAttribute("aria-selected", String(on));
                t.tabIndex = on ? 0 : -1;
                document.getElementById(t.getAttribute("aria-controls")).hidden = !on;
            });
            if (focus) tab.focus();
        };

        tabs.forEach((tab, i) => {
            tab.addEventListener("click", () => select(tab));
            tab.addEventListener("keydown", (e) => {
                let next = null;
                if (e.key === "ArrowRight") next = tabs[(i + 1) % tabs.length];
                if (e.key === "ArrowLeft") next = tabs[(i - 1 + tabs.length) % tabs.length];
                if (e.key === "Home") next = tabs[0];
                if (e.key === "End") next = tabs[tabs.length - 1];
                if (next) { e.preventDefault(); select(next, true); }
            });
        });
    });

    /* ---------- Pricing: monthly / annual ---------- */
    // Skipped when the pricing section is absent (it's currently commented out in index.html).
    const pricing = document.getElementById("pricing");
    const billingSwitch = document.querySelector("[data-billing]");

    if (pricing && billingSwitch) {
        const setPeriod = (period) => {
            pricing.dataset.period = period;
            billingSwitch.setAttribute("aria-checked", String(period === "annual"));
            pricing.querySelectorAll("[data-monthly][data-annual]").forEach((el) => {
                el.textContent = el.dataset[period];
            });
        };

        billingSwitch.addEventListener("click", () => {
            setPeriod(pricing.dataset.period === "annual" ? "monthly" : "annual");
        });
        pricing.querySelectorAll(".billing-opt").forEach((opt) => {
            opt.addEventListener("click", () => setPeriod(opt.dataset.for));
        });
    }

    /* ---------- Hero intro video ---------- */
    // Picks the vertical cut on desktop and the horizontal cut below 1025px, swapping (and keeping
    // the playback position) if the viewport crosses that line. Hides itself if a file is missing.
    const heroVideo = document.querySelector("[data-hero-video]");
    if (heroVideo) {
        const grid = heroVideo.closest(".hero-grid");
        const video = heroVideo.querySelector("video");
        const soundBtn = heroVideo.querySelector("[data-video-sound]");
        const desktop = window.matchMedia("(min-width: 1025px)");
        const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

        const loadCut = () => {
            const cut = desktop.matches ? "vertical" : "horizontal";
            if (video.dataset.cut === cut) return;

            // First load: autoplay muted unless the visitor prefers reduced motion.
            // Later swaps: keep playing only if it was already playing.
            const isSwap = Boolean(video.dataset.cut);
            const shouldPlay = isSwap ? !video.paused : !reduceMotion.matches;
            const resumeAt = isSwap ? video.currentTime : 0;

            heroVideo.hidden = false;
            grid.classList.add("has-video");
            video.dataset.cut = cut;
            video.poster = cut === "vertical" ? video.dataset.posterVertical : video.dataset.posterHorizontal;
            video.src = video.dataset[cut];
            video.addEventListener("loadedmetadata", () => {
                if (resumeAt) video.currentTime = resumeAt;
                if (shouldPlay) video.play().catch(() => { /* autoplay blocked; poster + button remain */ });
            }, { once: true });
        };

        // If the video can't play (e.g. the host ignores byte-range requests, which iOS requires),
        // fall back to the poster frame as a still image. Only hide the block if the poster is missing too.
        let still = null;
        video.addEventListener("error", () => {
            const hide = () => {
                heroVideo.hidden = true;
                grid.classList.remove("has-video");
            };
            if (!video.poster) return hide();
            if (!still) {
                still = new Image();
                still.alt = video.getAttribute("aria-label") || "";
                still.addEventListener("error", hide);
                video.after(still);
            }
            still.src = video.poster;
            video.hidden = true;
            soundBtn.hidden = true;
        });

        soundBtn.addEventListener("click", () => {
            video.muted = false;
            video.loop = false;
            video.controls = true;
            video.currentTime = 0;
            video.play().catch(() => {});
            soundBtn.hidden = true;
            video.focus();
        });

        desktop.addEventListener("change", loadCut);
        loadCut();
    }

    /* ---------- FAQ: one open at a time (fallback for browsers without <details name>) ---------- */
    const faqs = Array.from(document.querySelectorAll(".faq-list details"));
    faqs.forEach((d) => {
        d.addEventListener("toggle", () => {
            if (d.open) faqs.forEach((other) => { if (other !== d) other.open = false; });
        });
    });

    /* ---------- Cal.com inline booking ---------- */
    const bookingCalendar = document.getElementById("my-cal-inline-disco");
    if (bookingCalendar) {
        (function (C, A, L) {
            const queue = (api, args) => api.q.push(args);
            const doc = C.document;
            C.Cal = C.Cal || function () {
                const cal = C.Cal;
                const args = arguments;
                if (!cal.loaded) {
                    cal.ns = {};
                    cal.q = cal.q || [];
                    const script = doc.createElement("script");
                    script.src = A;
                    doc.head.appendChild(script);
                    cal.loaded = true;
                }
                if (args[0] === L) {
                    const api = function () { queue(api, arguments); };
                    const namespace = args[1];
                    api.q = api.q || [];
                    if (typeof namespace === "string") {
                        cal.ns[namespace] = cal.ns[namespace] || api;
                        queue(cal.ns[namespace], args);
                        queue(cal, ["initNamespace", namespace]);
                    } else {
                        queue(cal, args);
                    }
                    return;
                }
                queue(cal, args);
            };
        })(window, "https://app.cal.com/embed/embed.js", "init");

        window.Cal("init", "disco", { origin: "https://app.cal.com" });
        window.Cal.config = window.Cal.config || {};
        window.Cal.config.forwardQueryParams = true;

        window.Cal.ns.disco("inline", {
            elementOrSelector: "#my-cal-inline-disco",
            config: { layout: "month_view", useSlotsViewOnSmallScreen: "true" },
            calLink: "godsofroofing/disco",
        });
        window.Cal.ns.disco("ui", { hideEventTypeDetails: false, layout: "month_view" });
    }

    /* ---------- Latest YouTube Shorts ---------- */
    const shortsGrid = document.querySelector("[data-shorts-grid]");
    const shortsStatus = document.querySelector("[data-shorts-status]");

    if (shortsGrid && shortsStatus) {
        const makeShortCard = ({ id, title }) => {
            const player = document.createElement("div");
            player.className = "short-player";

            const iframe = document.createElement("iframe");
            iframe.src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&playsinline=1`;
            iframe.title = `${title} — YouTube Short`;
            iframe.loading = "lazy";
            iframe.referrerPolicy = "strict-origin-when-cross-origin";
            iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
            iframe.allowFullscreen = true;
            player.append(iframe);

            const copy = document.createElement("div");
            copy.className = "short-card-copy";

            const heading = document.createElement("h3");
            heading.textContent = title;
            copy.append(heading);

            const card = document.createElement("article");
            card.className = "short-card";
            card.append(player, copy);
            return card;
        };

        fetch("/api/latest-shorts", { headers: { Accept: "application/json" } })
            .then((response) => {
                if (!response.ok) throw new Error(`Shorts feed request failed (${response.status})`);
                return response.json();
            })
            .then((data) => {
                if (!Array.isArray(data.shorts)) throw new Error("Shorts feed response was invalid");

                const shorts = data.shorts.filter((short) =>
                    short
                    && typeof short.id === "string"
                    && /^[A-Za-z0-9_-]{11}$/.test(short.id)
                    && typeof short.title === "string"
                    && typeof short.publishedAt === "string"
                );
                shortsGrid.replaceChildren(...shorts.map(makeShortCard));
                shortsStatus.hidden = shorts.length > 0;
                if (!shorts.length) shortsStatus.textContent = "No recent Shorts are available right now.";
            })
            .catch((error) => {
                console.error("Could not load the latest YouTube Shorts.", error);
                shortsStatus.textContent = "The latest Shorts couldn't load right now. Please try again later.";
                shortsStatus.hidden = false;
            });
    }

    /* ---------- Footer year ---------- */
    const year = document.querySelector("[data-year]");
    if (year) year.textContent = new Date().getFullYear();
})();