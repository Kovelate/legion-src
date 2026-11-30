((root) => {
    const H = {
        get el() {
            return (S.box && S.box.parentNode) || S.hold;
        },
        chat: null,
    };
    const S = {
        hold: null,
        box: null,
        ctx: null,
        inst: null,
        docks: new Map(),
        fl: null,
        place: "",
        c: {
            city: null,
            mine: null,
        },
        watchT: 0,
        pollT: 0,
        cntT: 0,
        watching: "",
        loaded: {
            city: false,
            mine: false,
        },
        syncAt: 0,
        hidAt: 0,
        fullT: 0,
    };
    const tagM = (m) => ({
        ...m,
        id: "m:" + m.id,
        rm: "mine",
    });
    const flags = (h) => ({
        on: !!(h && h.c1 && (h.cc || h.mc)),
        g: !!(h && h.cc),
        tr: !!(h && h.cc && h.ct),
        dm: !!(window.LGDm && h && h.cd),
        mn: !!(h && h.mc),
        gl: !!(h && h.gch),
    });
    const on = () => !!(S.inst && H.chat && H.chat.on);
    const rooms = () => {
        const F = flags(S.ctx && S.ctx.hero());
        return [
            ...(F.g
                ? [
                      "city",
                  ]
                : []),
            ...(F.mn
                ? [
                      "mine",
                  ]
                : []),
        ];
    };
    const D = () => root.document;
    const esc = (s) =>
        String(s ?? "").replace(
            /[&<>"']/g,
            (c) =>
                ({
                    "&": "&amp;",
                    "<": "&lt;",
                    ">": "&gt;",
                    '"': "&quot;",
                    "'": "&#39;",
                })[c],
        );

    function make() {
        if (S.inst || !root.LGChat || !D()) return S.inst;
        S.hold = D().createElement("div");
        S.hold.className = "co-host";
        S.hold.innerHTML = root.LGChat.html({
            name: "Чат",
            ph: "Написать в чат города…",
            one: true,
        });
        S.box = S.hold.querySelector(".cy-chat");
        S.inst = root.LGChat.make({
            one: true,
            state: () => H,
            X: () => S.ctx,
            key: "lgChatOne",
            name: "Чат",
            ph: "Написать в чат города…",
            where: "в чате",
            base: "/api/city/chat",
            baseFor: (rm) => (rm === "mine" ? "/api/mine/chat" : "/api/city/chat"),
            say: "/api/chat/say",
            sayTo: (tab) =>
                V.on
                    ? {
                          url: "/api/msg/say",
                          body: {
                              id: CHAN_OF[tab] || "city:g",
                              cid: cidNew(),
                          },
                      }
                    : {
                          url: "/api/chat/say",
                          body:
                              tab === "mn"
                                  ? {
                                        room: "mine",
                                    }
                                  : {
                                        room: "city",
                                        ...(tab === "tr"
                                            ? {
                                                  k: "tr",
                                              }
                                            : {}),
                                    },
                      },
            tag: (m, rm) =>
                V.on && m && typeof m.c === "string" && TAB_OF(m.c)
                    ? fromSvc(m)
                    : rm === "mine"
                      ? tagM(m)
                      : m,

            svc: () => V.on,
            glSay: (t) => svcGlSay(t),
            onTab: (t) => {
                if (V.on && t === "gl") svcGlMeta();
                if (V.on) svcPollSet();
            },
            glIn: () => {
                if (V.on) svcList(true);
            },
            onError: (er) => {
                if (V.on && DOWN_RE.test(String(er || ""))) svcDown();
            },
            block: (nk, on, name) => svcBlock(nk, on, name),

            older: async (tab, before) => {
                if (V.on) {
                    const r = await S.ctx.api(
                        `/api/msg/feed?id=${encodeURIComponent(CHAN_OF[tab] || "city:g")}&before=${encodeURIComponent(before)}`,
                    );
                    return r && r.ok
                        ? {
                              chat: (r.msgs || []).map(fromSvc),
                              more: !!r.more,
                          }
                        : null;
                }
                const room = tab === "mn" ? "mine" : "city",
                    r = await S.ctx.api(
                        `/api/chat/feed?room=${room}&before=${encodeURIComponent(before)}${tab === "tr" ? "&k=tr" : ""}`,
                    );
                if (!r || !r.ok) return null;
                return {
                    chat: (r.chat || []).map((m) =>
                        room === "mine"
                            ? tagM(m)
                            : tab === "tr"
                              ? {
                                    ...m,
                                    k: "tr",
                                }
                              : m,
                    ),
                    more: !!r.more,
                };
            },
            flags,
            trade: true,

            win: {
                key: "lgChatOneWin",
            },
            bubble: (l, t, id) => {
                if (String(id).startsWith("m:") || String(id).startsWith("mine#")) return;
                const C = root.LGCity;
                if (C && C.bubble) C.bubble(l, t, id);
            },
            unbubble: (id) => {
                const C = root.LGCity;
                if (C && C.unbubble) C.unbubble(id);
            },
        });
        return S.inst;
    }

    function init(ctx) {
        S.ctx = ctx;
        if (!make()) return;
        S.inst.init();
        setsAdd();
        if (!on()) {
            hide();
            stopAll();
            svcStop();
            return;
        }
        const box = S.box;
        if (box && !box.dataset.coBound) {
            box.dataset.coBound = "1";

            new MutationObserver(() => sync()).observe(box, {
                attributes: true,
                attributeFilter: [
                    "class",
                ],
            });
        }
        place();
        sync();

        if (!S.onSent) {
            S.onSent = true;
            root.dispatchEvent(new root.CustomEvent("lg-chatone-on"));
        }
    }

    function setsAdd() {
        const L = root.LGSettings;
        if (!L || !L.add || S.setsOn) return;
        S.setsOn = true;
        L.add({
            id: "chat",
            title: "Чат",
            when: () => on(),
            render(el) {
                const draw = (msg) => {
                    const own = !!(S.inst && S.inst.tabsSaved());
                    el.innerHTML =
                        `<p class="co-set-t">Вкладки чата можно менять местами: потяни вкладку (на телефоне - подержи) или Alt+стрелка. «Общий» всегда первый.</p>` +
                        `<button type="button" class="btn ghost sm" data-a="tabs-reset"${own ? "" : " disabled"}>Сбросить порядок вкладок</button>` +
                        `<p class="co-set-m" role="status">${msg || (own ? "" : "Сейчас порядок по умолчанию.")}</p>` +
                        (V.on && V.ign && V.ign.length
                            ? `<p class="co-set-t">В блоке - не видно в чатах, не пишут тебе лично:</p><p class="co-set-b">${V.ign
                                  .slice(0, 50)
                                  .map(
                                      (l) =>
                                          `<button type="button" class="btn ghost sm" data-unblk="${esc(l)}" title="Снять блок">${esc(l)} ×</button>`,
                                  )
                                  .join(" ")}</p>`
                            : "");
                    el.querySelector('[data-a="tabs-reset"]').onclick = () => {
                        if (S.inst) S.inst.tabsReset();
                        draw("Порядок вкладок сброшен.");
                    };
                    for (const b of el.querySelectorAll("[data-unblk]"))
                        b.onclick = () => {
                            const l = b.dataset.unblk;
                            svcBlock(l, false).then((ok) => draw(ok ? `${l}: блок снят.` : ""));
                        };
                };
                draw("");
            },
        });
    }
    function hide() {
        if (S.fl) S.fl.hidden = true;
    }
    function stopAll() {
        clearInterval(S.watchT);
        clearInterval(S.pollT);
        clearInterval(S.cntT);
        S.watchT = S.pollT = S.cntT = 0;
        if (S.watching) {
            S.watching = "";
            S.ctx &&
                S.ctx.api("/api/chat/watch", {
                    on: false,
                });
        }
    }

    async function feed(room, since) {
        S.syncAt = Date.now();
        const c = S.c[room],
            r = await S.ctx.api(
                `/api/chat/feed?room=${room}${since && c != null ? "&c=" + c : ""}`,
            );
        if (!r || !r.ok) {
            if (r && r.error === "чат пока закрыт") S.loaded[room] = false;
            return;
        }

        if (since && c != null && r.c != null && +r.c < +c) {
            S.loaded[room] = false;
            return feed(room, false);
        }
        if (!since) {
            S.inst.enter(
                {
                    ...r,
                    chat: (r.chat || []).map((m) => (room === "mine" ? tagM(m) : m)),
                },
                room,
            );
            S.loaded[room] = true;
        } else
            S.inst.apply(
                {
                    chat: (r.chat || []).map((m) => (room === "mine" ? tagM(m) : m)),
                    chatDel: (r.chatDel || []).map((id) => (room === "mine" ? "m:" + id : id)),
                },
                room,
            );
        if (r.c != null) S.c[room] = since ? Math.max(+S.c[room] || 0, +r.c || 0) : +r.c || 0;
    }

    async function watchNow(R, force) {
        const c = {};
        for (const room of R) if (S.loaded[room] && S.c[room] != null) c[room] = S.c[room];
        const r = await S.ctx.api("/api/chat/watch", {
            on: true,
            rooms: R,
            ...(Object.keys(c).length
                ? {
                      c,
                  }
                : {}),
        });
        if (!on() || !isOpen() || S.watching !== R.join(",")) return;
        for (const room of R) {
            if (!r || !r.ok) {
                if (force) feed(room, S.loaded[room]);
                continue;
            }
            const last = r.last ? r.last[room] : null;
            if (last != null && S.c[room] != null && +last < +S.c[room]) {
                S.loaded[room] = false;
                feed(room, false);
                continue;
            }

            const miss =
                !!(r.miss && r.miss[room] > 0) &&
                !(last != null && S.c[room] != null && +S.c[room] >= +last);
            if (force || miss || !S.loaded[room]) feed(room, S.loaded[room]);
        }
    }

    function resync() {
        if (!on() || !S.ctx || V.on) return;
        if (Date.now() - S.syncAt < 3000) return;
        S.syncAt = Date.now();
        if (isOpen()) {
            const R = rooms();
            if (R.length && S.watching === R.join(",")) watchNow(R, false);
            else sync();
        } else count();
    }
    if (root.document && root.document.addEventListener)
        root.document.addEventListener("visibilitychange", () => {
            if (root.document.hidden) {
                S.hidAt = Date.now();
                return;
            }
            if (S.hidAt && Date.now() - S.hidAt > 20000) resync();
            S.hidAt = 0;
        });

    function onFeed(room, d) {
        if (!on() || !d || V.on) return;
        const mine = room === "mine";

        if (d.c != null && S.c[room] != null && +d.c < +S.c[room] && !S.fullT)
            S.fullT = setTimeout(() => {
                S.fullT = 0;
                if (on() && isOpen()) {
                    S.loaded[room] = false;
                    feed(room, false);
                }
            }, 1500);
        S.inst.apply(
            {
                ...(d.chat
                    ? {
                          chat: d.chat.map((m) => (mine ? tagM(m) : m)),
                      }
                    : {}),
                ...(d.chatDel
                    ? {
                          chatDel: d.chatDel.map((id) => (mine ? "m:" + id : id)),
                      }
                    : {}),
                ...(d.chatMe
                    ? {
                          chatMe: d.chatMe,
                      }
                    : {}),
            },
            room,
        );
        if (d.c != null) S.c[room] = Math.max(+S.c[room] || 0, +d.c || 0);
    }

    function enterFeed(room, r) {
        if (!on() || !r || V.on) return;
        S.inst.enter(
            {
                ...r,
                chat: (r.chat || []).map((m) => (room === "mine" ? tagM(m) : m)),
            },
            room,
        );
        S.loaded[room] = true;
        if (r.c != null) S.c[room] = +r.c || 0;
    }
    const isOpen = () => !!(H.chat && H.chat.open);
    function sync() {
        if (!on()) {
            stopAll();
            svcStop();
            return;
        }
        if (svcWant()) {
            svcSync();
            return;
        }
        if (V.on) {
            svcStop();
            S.inst.init();
        }
        const R = rooms(),
            key = isOpen() ? R.join(",") : "";
        if (key !== S.watching) {
            S.watching = key;
            clearInterval(S.watchT);
            clearInterval(S.pollT);
            clearInterval(S.cntT);
            S.watchT = S.pollT = S.cntT = 0;
            if (key) {
                const w = () => {
                    if (!root.document || !root.document.hidden) watchNow(R, false);
                };
                S.watchT = setInterval(w, +root.LG_CHAT_WATCH_MS || 60_000);

                S.syncAt = Date.now();
                watchNow(R, true);

                const U = root.LGSiteUi,
                    B =
                        U && U.backoff
                            ? U.backoff({
                                  steps: U.POLL_STEPS,
                                  jitter: 0.5,
                                  up: true,
                              })
                            : null;
                let at = Date.now() + (B ? B.peek() : 10000);
                S.pollT = setInterval(() => {
                    if (S.ctx.live && S.ctx.live()) return;
                    if (root.document && root.document.hidden) return;
                    if (S.ctx.pollOk && !S.ctx.pollOk()) return;
                    if ((U && U.hold && U.hold.left()) || Date.now() < at) return;
                    at = Date.now() + (B ? B.peek() : 10000);
                    for (const room of R) feed(room, S.loaded[room]);
                }, 5000);
            } else {
                S.ctx.api("/api/chat/watch", {
                    on: false,
                });
                S.cntT = setInterval(count, 60_000);
            }
        }
    }

    async function count() {
        if (!on() || isOpen() || (root.document && root.document.hidden)) return;
        const q = [
            S.c.city != null ? "city=" + S.c.city : "",
            S.c.mine != null ? "mine=" + S.c.mine : "",
        ]
            .filter(Boolean)
            .join("&");
        if (!q) return;
        const r = await S.ctx.api("/api/chat/count?" + q);
        if (!r || !r.ok) return;
        if (r.city) {
            S.inst.unAdd("g", r.city.g);
            S.inst.unAdd("tr", r.city.tr);
            S.c.city = r.city.c;
            S.loaded.city = true;
        }
        if (r.mine) {
            S.inst.unAdd("mn", r.mine.g);
            S.c.mine = r.mine.c;
            S.loaded.mine = true;
        }

        if (r.city) S.loaded.city = false;
        if (r.mine) S.loaded.mine = false;
    }

    const CHAN_OF = {
        g: "city:g",
        tr: "city:tr",
        mn: "mine",
    };
    const TAB_OF = (id) =>
        id === "city:g"
            ? "g"
            : id === "city:tr"
              ? "tr"
              : id === "mine"
                ? "mn"
                : /^guild:\d+$/.test(id)
                  ? "gl"
                  : "";
    const ROOM_OF = (id) =>
        id === "mine" ? "mine" : id === "city:g" || id === "city:tr" ? "city" : "gl";
    const DOWN_RE = /сейчас недоступ/;
    const idGt = (a, b) => {
        a = String(a || "");
        b = String(b || "");
        return a.length !== b.length ? a.length > b.length : a > b;
    };
    const cidNew = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const V = {
        on: false,
        down: false,
        listing: false,
        listed: false,
        gid: "",
        ch: {},
        me: {},
        meK: {},
        ign: null,
        L: null,
        key: "",
        busy: false,
        again: false,
        pollT: 0,
        metaG: "",
        fk: "",
        loading: {},
        unwatch: null,
        offBg: null,
        subd: "",
        ignAt: 0,
        ignBusy: false,
        dmBanK: null,
    };
    const svcWant = () => {
        const h = S.ctx && S.ctx.hero();
        return !!(h && h.sv) && !V.down;
    };
    const svcVis = () => {
        const B = root.LGSiteUi && root.LGSiteUi.bg;
        return !((B && B.state && B.state() === "hidden") || (D() && D().hidden));
    };
    const svcLive = () => !!(V.L && V.L.ok && V.L.sid);

    const BADGES = [
        "aw",
        "r",
        "cn",
        "gt",
        "pn",
        "pm",
        "pe",
        "st",
    ];
    const gcOf = (m) => ({
        id: String(m.id),
        tid: m.s ? "0" : String(m.a || ""),
        l: String(m.l || ""),
        n: String(m.n || m.l || ""),
        t: String(m.t || ""),
        at: +m.at || Date.now(),
    });
    function fromSvc(m) {
        const c = String(m.c || ""),
            tab = TAB_OF(c);
        if (tab === "gl") return S.inst.glMsg(gcOf(m));
        const x = {
            id: c + "#" + m.id,
            mid: String(m.id),
            s: +m.id || 0,
            l: String(m.l || "").toLowerCase(),
            n: String(m.n || m.l || ""),
            t: String(m.t || ""),
            at: +m.at || Date.now(),
            tb: tab,
        };
        for (const k of BADGES) if (m[k] != null) x[k] = m[k];
        if (m.cl != null) x.c = m.cl;
        if (tab === "tr") x.k = "tr";
        else if (tab === "mn") x.rm = "mine";
        if (m.s) x.ev = 1;
        return x;
    }
    function svcHook() {
        const LL = root.LGLiveLink;
        if (!V.unwatch && LL && LL.watch) {
            V.unwatch = LL.watch((L) => {
                V.L = L;
                V.key = "";
                L.addEventListener("msg", (e) => {
                    if (V.L === L && V.on) svcEv(e);
                });

                const up = () => {
                    if (V.L === L && V.on) {
                        V.key = "";
                        svcSync();
                    }
                };
                L.addEventListener("hi", up);
                L.addEventListener("open", up);
                L.addEventListener("down", () => {
                    if (V.L === L && V.on) {
                        V.key = "";
                        svcPollSet();
                    }
                });
            });
        }

        if (!V.offBg) {
            const B = root.LGSiteUi && root.LGSiteUi.bg;
            if (B && B.on)
                V.offBg = B.on((st) => {
                    if (V.on) {
                        svcSync();
                        if (st !== "hidden") svcIgnRe();
                    }
                });
        }
    }
    function svcSync() {
        if (!on() || !svcWant()) return;
        if (!V.on) {
            V.on = true;
            stopAll();
            svcHook();
        }
        if (!V.listed) {
            svcList(false);
            return;
        }
        const F = flags(S.ctx.hero()),
            fk = [
                F.g,
                F.tr,
                F.mn,
                F.gl,
            ]
                .map(Number)
                .join("");
        if (V.fk && fk !== V.fk) {
            V.fk = fk;
            svcList(true);
            return;
        }
        V.fk = fk;
        if (isOpen() && svcVis()) {
            const need = new Set();
            for (const id of svcIds(F)) {
                const x = V.ch[id];
                if (!x.loaded && Date.now() - x.failAt > 60000) need.add(ROOM_OF(id));
            }
            for (const room of need) svcLoad(room);
            if (H.chat && H.chat.tab === "gl") svcGlMeta();
        }
        svcPollSet();

        if (!Object.keys(V.loading).some((k) => V.loading[k])) svcSub(false);
    }

    function svcIds(F) {
        return Object.keys(V.ch).filter((id) => {
            const t = V.ch[id].tab;
            return (
                (t === "g" && F.g) ||
                (t === "tr" && F.tr) ||
                (t === "mn" && F.mn) ||
                (t === "gl" && F.gl)
            );
        });
    }
    function svcPlan() {
        const F = flags(S.ctx.hero()),
            full = isOpen() && svcVis(),
            ch = {},
            mode = {};
        for (const id of svcIds(F)) {
            const x = V.ch[id];
            if (full) {
                if (x.loaded) {
                    ch[id] = x.last;
                    mode[id] = "full";
                }
            } else if (x.tab === "gl") {
                ch[id] = x.last;
                mode[id] = "n";
            }
        }
        return {
            ch,
            mode,
        };
    }
    async function svcList(re) {
        if (V.listing) return;
        V.listing = true;
        const [r, ig] = await Promise.all([
            S.ctx.api("/api/msg/list"),
            V.ign ? null : S.ctx.api("/api/msg/ignore?id=city:g"),
        ]);
        V.listing = false;
        if (!V.on) return;
        if (!r || !r.ok || !Array.isArray(r.list)) {
            if (re && !(r && DOWN_RE.test(String(r.error || "")))) return;
            svcDown();
            return;
        }
        if (ig && ig.ok && Array.isArray(ig.ign)) svcIgn(ig.ign);
        const seen = new Set();
        for (const c of r.list) {
            const id = String((c && c.id) || ""),
                tab = TAB_OF(id);
            if (!tab) continue;
            seen.add(id);
            if (!V.ch[id])
                V.ch[id] = {
                    tab,
                    last: c.last != null ? String(c.last) : "",
                    loaded: false,
                    mode: "",
                    nSeen: 0,
                    failAt: 0,
                };
            if (tab === "gl" && V.gid !== id.slice(6)) {
                V.gid = id.slice(6);
                V.metaG = "";
                const m = /^\[(.+)\]/.exec(String(c.name || ""));
                S.inst.glSet({
                    g: V.gid,
                    name: m
                        ? {
                              name: String(c.name),
                              tag: m[1],
                          }
                        : null,
                });
            }
        }
        for (const id of Object.keys(V.ch)) if (!seen.has(id)) svcGone(id, true);
        V.listed = true;
        V.key = "";
        svcSync();
    }

    async function svcLoad(room) {
        if (V.loading[room]) return;
        const F = flags(S.ctx.hero()),
            ids = svcIds(F).filter((id) => ROOM_OF(id) === room);
        if (!ids.length) return;
        V.loading[room] = true;
        const rs = await Promise.all(
            ids.map((id) => S.ctx.api("/api/msg/feed?id=" + encodeURIComponent(id))),
        );
        V.loading[room] = false;
        if (!V.on) return;
        if (rs.some((r) => r && !r.ok && DOWN_RE.test(String(r.error || "")))) {
            svcDown();
            return;
        }
        const all = [];
        ids.forEach((id, i) => {
            const r = rs[i],
                x = V.ch[id];
            if (!x) return;
            if (!r || !r.ok) {
                x.failAt = Date.now();
                return;
            }
            const L = Array.isArray(r.msgs) ? r.msgs : [];

            x.loaded = true;
            x.failAt = 0;
            x.nSeen = 0;
            for (const m of L) if (!x.last || idGt(m.id, x.last)) x.last = String(m.id);
            all.push(...L);
        });
        if (room === "gl")
            S.inst.glSet({
                msgs: all.map(gcOf),
                reset: true,
            });
        else
            S.inst.enter(
                {
                    chat: all.map(fromSvc),
                    ...(V.me[room] || {}),
                    ...(room === "city" && V.ign
                        ? {
                              ign: V.ign,
                          }
                        : {}),
                },
                room,
            );
        svcSync();
    }

    async function svcSub(force) {
        const L = V.L;
        if (!L || !L.sid || typeof L.msub !== "function") {
            V.key = "";
            return;
        }
        const p = svcPlan(),
            key =
                L.sid +
                "|" +
                Object.keys(p.ch)
                    .sort()
                    .map((id) => id + ":" + p.mode[id])
                    .join(",");
        if (!force && key === V.key) return;
        if (!Object.keys(p.ch).length && V.subd !== L.sid) {
            V.key = key;
            return;
        }
        if (V.busy) {
            V.again = true;
            return;
        }
        V.busy = true;
        V.key = key;

        for (const id of Object.keys(V.ch)) {
            const x = V.ch[id];
            if (x.nSeen) S.inst.unAdd(x.tab, -x.nSeen);
            x.nSeen = 0;
            x.mode = p.mode[id] || "";
        }
        let r = null;
        try {
            r = await L.msub(p);
        } catch (e) {
            r = {
                ok: false,
                error: String((e && e.message) || e),
            };
        }
        V.busy = false;
        if (!V.on) return;
        if (!r || !r.ok) {
            if (r && DOWN_RE.test(String(r.error || ""))) {
                svcDown();
                return;
            }
            V.key = "";
            V.again = false;
            return;
        }
        V.subd = Object.keys(p.ch).length ? L.sid : "";
        if (V.L === L) svcIn(r, p, L.sid);
        if (V.again) {
            V.again = false;
            svcSub(false);
        }
    }
    function svcIn(r, p, sid) {
        for (const id of Object.keys(r.gone || {})) svcGone(id);
        const reload = new Set();
        for (const id of Object.keys(r.gap || {})) {
            const x = V.ch[id];
            if (x && x.mode === "full") {
                x.loaded = false;
                reload.add(ROOM_OF(id));
            }
        }

        for (const id of Object.keys(p.ch)) {
            const x = V.ch[id];
            if (!x || p.mode[id] !== "full") continue;
            if (!x.last && x.sid && x.sid !== sid) {
                x.loaded = false;
                reload.add(ROOM_OF(id));
            }
            x.sid = sid;
        }
        for (const id of Object.keys(r.miss || {}))
            if (!r.gap || !r.gap[id]) svcMsgs(id, r.miss[id]);
        for (const id of Object.keys(r.n || {})) svcN(id, r.n[id]);
        for (const id of Object.keys(r.me || {})) svcMe(id, r.me[id]);
        for (const room of reload) svcLoad(room);
    }
    function svcMsgs(id, L) {
        const x = V.ch[id];
        if (!x || !Array.isArray(L)) return;
        const fresh = L.filter((m) => m && m.id != null && (!x.last || idGt(m.id, x.last)));
        if (!fresh.length) return;
        for (const m of fresh) if (!x.last || idGt(m.id, x.last)) x.last = String(m.id);
        if (x.tab === "gl")
            S.inst.apply({
                chat: fresh.map(fromSvc),
            });
        else
            S.inst.apply(
                {
                    chat: fresh.map(fromSvc),
                },
                ROOM_OF(id),
            );
    }
    function svcN(id, n) {
        const x = V.ch[id];
        if (!x || x.mode !== "n") return;
        const d = (+n || 0) - x.nSeen;
        if (d > 0) S.inst.unAdd(x.tab, d);
        x.nSeen = +n || 0;
    }
    function svcMe(id, me) {
        const room = ROOM_OF(id);
        if (room === "gl" || !me || typeof me !== "object") return;

        if ("dmBan" in me && root.LGDm && root.LGDm.banSet) {
            const k = JSON.stringify(me.dmBan || null);
            if (V.dmBanK !== k) {
                const say = V.dmBanK !== null;
                V.dmBanK = k;
                root.LGDm.banSet(me.dmBan || null, say);
            }
        }
        const k = JSON.stringify(me);
        if (V.meK[room] === k) return;
        V.meK[room] = k;
        V.me[room] = {
            mod: me.mod || null,
            muted: me.muted || null,
        };
        S.inst.apply(
            {
                chatMe: me,
            },
            room,
        );
    }

    function svcGone(id, quiet) {
        const x = V.ch[id];
        if (!x) return;
        if (x.nSeen) S.inst.unAdd(x.tab, -x.nSeen);
        delete V.ch[id];
        if (x.tab === "gl") {
            V.gid = "";
            V.metaG = "";
            if (!quiet) S.inst.glOff();
        }
    }
    function svcEv(e) {
        let d = null;
        try {
            d = JSON.parse(e.data);
        } catch (er) {
            d = null;
        }
        if (!d || typeof d !== "object") return;
        if (d.resync) {
            svcSub(true);
            return;
        }
        const id = String(d.c || ""),
            x = V.ch[id];
        if (!x) return;
        if (Array.isArray(d.m)) {
            if (x.mode === "full") svcMsgs(id, d.m);
            return;
        }
        if (Array.isArray(d.del)) {
            const ids = d.del.map((n) => (x.tab === "gl" ? "g" + n : id + "#" + n));
            if (x.tab === "gl")
                S.inst.apply({
                    chatDel: ids,
                });
            else
                S.inst.apply(
                    {
                        chatDel: ids,
                    },
                    ROOM_OF(id),
                );
            return;
        }
        if (d.n != null) {
            svcN(id, d.n);
            return;
        }
        if (d.me) {
            svcMe(id, d.me);
            return;
        }
        if (d.gone) svcGone(id);
    }

    function svcPollSet() {
        const want = V.on && V.listed && isOpen() && svcVis() && !svcLive();
        if (want && !V.pollT) V.pollT = setInterval(svcPoll, +root.LG_CHAT_POLL_MS || 15000);
        else if (!want && V.pollT) {
            clearInterval(V.pollT);
            V.pollT = 0;
        }
    }
    async function svcPoll() {
        if (!V.on || !isOpen() || !svcVis() || svcLive()) {
            svcPollSet();
            return;
        }

        if (V.L && S.ctx.pollOk && !S.ctx.pollOk()) return;
        const U = root.LGSiteUi;
        if (U && U.hold && U.hold.left && U.hold.left()) return;
        const tab = H.chat && H.chat.tab,
            id = Object.keys(V.ch).find((k) => V.ch[k].tab === tab);
        if (!id) return;
        const x = V.ch[id];
        if (!x.loaded) {
            svcLoad(ROOM_OF(id));
            return;
        }
        const r = await S.ctx.api(
            "/api/msg/feed?id=" +
                encodeURIComponent(id) +
                (x.last ? "&after=" + encodeURIComponent(x.last) : ""),
        );
        if (!V.on) return;
        if (r && !r.ok && DOWN_RE.test(String(r.error || ""))) {
            svcDown();
            return;
        }
        if (r && r.ok) svcMsgs(id, r.msgs);
    }

    async function svcGlMeta() {
        if (!V.on || !V.gid || V.metaG === V.gid) return;
        const gid = V.gid;
        V.metaG = gid;
        const x = V.ch["guild:" + gid],
            r = await S.ctx.api(
                "/api/guilds/chat" + (x && x.last ? "?after=" + encodeURIComponent(x.last) : ""),
            );
        if (!V.on || V.gid !== gid || !r || !r.ok || (r.guild != null && String(r.guild) !== gid))
            return;
        S.inst.glSet({
            ...(r.name
                ? {
                      name: {
                          name: String(r.name),
                          tag: r.tag ? String(r.tag) : "",
                      },
                  }
                : {}),
            mute: r.mute || null,
            mod: !!r.mod,
            lead: r.lead || null,
        });
    }

    function svcGlSay(t) {
        if (!V.on || !V.gid) return null;
        return S.ctx
            .api("/api/msg/say", {
                id: "guild:" + V.gid,
                t,
                cid: cidNew(),
            })
            .then((r) =>
                r && r.ok && r.msg
                    ? {
                          ...r,
                          msg: gcOf(r.msg),
                      }
                    : r,
            );
    }

    function svcIgn(list, msg) {
        V.ign = list.map((x) => String(x).toLowerCase());
        V.ignAt = Date.now();
        if (S.inst) S.inst.ignSet(V.ign, msg);
        const M = root.LGDm;
        if (M && M.useBlock) {
            M.useBlock(svcBlock);
            M.blkSet(V.ign);
        }
    }

    async function svcIgnRe() {
        if (!V.on || !V.listed || V.ignBusy || Date.now() - V.ignAt < 60000 || !svcVis()) return;
        V.ignBusy = true;
        const r = await S.ctx.api("/api/msg/ignore?id=city:g");
        V.ignBusy = false;
        if (!V.on) return;
        if (r && r.ok && Array.isArray(r.ign)) {
            if (r.ign.join() !== (V.ign || []).join()) svcIgn(r.ign);
            else V.ignAt = Date.now();
        }
    }
    const toast = (t, bad) => {
        const U = root.LGSiteUi;
        if (U && U.toast) U.toast(t, bad);
    };

    async function svcBlock(nk, on, name) {
        const l = String(nk || "")
            .toLowerCase()
            .replace(/^@/, "")
            .trim();
        if (!l || !V.on || !S.ctx) return false;
        const who = name || l,
            U = root.LGSiteUi;
        if (
            on &&
            U &&
            U.ask &&
            !(await U.ask({
                title: `Блок: ${who}?`,
                text: "Его сообщений не будет видно ни в одном чате, писать тебе в личку и звать в друзья он не сможет. Дружба и заявки между вами пропадут.",
                note: "Снять - здесь же: меню ника → «Снять блок».",
                yes: "Блок",
                danger: true,
            }))
        )
            return false;
        const r = await S.ctx.api("/api/msg/ignore", {
            login: l,
            on: !!on,
            id: "city:g",
        });
        if (!V.on) return false;
        if (!r || !r.ok) {
            if (r && DOWN_RE.test(String(r.error || ""))) {
                svcDown();
                toast("Чат сейчас недоступен - попробуй ещё раз", true);
                return false;
            }
            toast((r && r.error) || "не вышло - нет связи", true);
            return false;
        }
        let ign = Array.isArray(r.ign) ? r.ign : V.ign || [];
        if (on) {
            let b = await S.ctx.api("/api/dm/block", {
                login: l,
                on: true,
            });

            while (V.on && (!b || !b.ok)) {
                console.warn("[чат] блок платформы не поставлен", b && b.error);
                const again =
                    U &&
                    U.ask &&
                    (await U.ask({
                        title: "Блок поставлен не везде",
                        text: `Здесь ${who} тебе не напишет, но на других каналах писать в личку и звать в друзья пока может.`,
                        yes: "Повторить",
                        no: "Позже",
                    }));
                if (!again) {
                    toast(`${who}: блок только на этом канале - повтори позже`, true);
                    break;
                }
                b = await S.ctx.api("/api/dm/block", {
                    login: l,
                    on: true,
                });
            }
            if (!ign.includes(l))
                ign = [
                    ...ign,
                    l,
                ];
        }
        svcIgn(ign, on ? `${who}: блок - не видно и не пишет тебе лично` : `${who}: блок снят`);
        return true;
    }
    function svcStop() {
        if (!V.on) return;
        if (root.LGDm && root.LGDm.useBlock) {
            root.LGDm.useBlock(null);
            root.LGDm.blkSet([]);
        }
        V.ign = null;
        V.dmBanK = null;
        V.on = false;
        V.key = "";
        V.again = false;
        if (V.pollT) {
            clearInterval(V.pollT);
            V.pollT = 0;
        }
        if (V.L && V.L.sid && V.subd === V.L.sid && typeof V.L.msub === "function")
            V.L.msub({
                ch: {},
                mode: {},
            });
        V.subd = "";
        for (const id of Object.keys(V.ch)) {
            const x = V.ch[id];
            if (x.nSeen) S.inst.unAdd(x.tab, -x.nSeen);
        }
        V.listed = false;
        V.ch = {};
        V.gid = "";
        V.me = {};
        V.meK = {};
        V.metaG = "";
        V.fk = "";
        V.loading = {};
        S.loaded = {
            city: false,
            mine: false,
        };
        S.watching = "";
    }

    function svcDown() {
        if (V.down) return;
        V.down = true;
        if (root.console) root.console.info("[чат] сервис сообщений недоступен - прежний чат");
        svcStop();
        if (S.inst) S.inst.init();
        sync();
    }

    function dock(k, sceneRoot) {
        S.docks.delete(k);
        if (sceneRoot) S.docks.set(k, sceneRoot);
        place();
    }

    const covered = () => !!(D() && D().documentElement.classList.contains("gu-wopen"));
    const shown = (x) =>
        !covered() && !!(x && x.isConnected && x.getClientRects && x.getClientRects().length);
    function place() {
        if (!S.inst || !S.box) return;
        const box = S.box;
        if (!on()) {
            hide();
            return;
        }

        const l0 = box.querySelector(".cy-chat-l"),
            par0 = box.parentNode;
        const sv =
            l0 && l0.clientHeight
                ? {
                      end: l0.scrollHeight - l0.scrollTop - l0.clientHeight < 40,
                      top: l0.scrollTop,
                  }
                : S.sv || null;
        if (sv) S.sv = sv;
        let at = null,
            k0 = "";

        for (const [k, x] of [
            ...S.docks,
        ].reverse()) {
            if (!x.isConnected) {
                S.docks.delete(k);
                continue;
            }
            if (shown(x) && (k !== "city" || !at)) {
                if (k === "city") {
                    if (!at) {
                        at = x;
                        k0 = k;
                    }
                    continue;
                }
                at = x;
                k0 = k;
                break;
            }
        }

        const leave = (to) => {
            if (!par0 || to === par0 || (to && to.contains(par0))) return;
            let from = null;
            for (const x of S.docks.values())
                if (x !== to && x.contains(box)) {
                    from = x;
                    break;
                }
            if (!from) return;
            const ph = D().createElement("div");
            ph.className = "cy-chat co-slot";
            ph.hidden = true;
            ph.setAttribute("aria-hidden", "true");
            box.before(ph);
        };
        if (at) {
            leave(at);
            const slot = [
                ...at.querySelectorAll(".cy-chat"),
            ].find((x) => x !== box);
            if (slot) {
                slot.replaceWith(box);
            } else if (!at.contains(box)) at.appendChild(box);
            if (S.fl) S.fl.hidden = true;
        } else {
            const fl = floatEl();
            if (box.parentNode !== fl) {
                leave(fl);
                fl.appendChild(box);
            }
            fl.hidden = false;
        }

        const want =
            k0 === "mine"
                ? "mn"
                : k0 === "city"
                  ? "g"
                  : k0 === "guildhall" && H.chat && H.chat.gl
                    ? "gl"
                    : "";
        const auto =
            H.chat &&
            (H.chat.tab === "g" ||
                H.chat.tab === "mn" ||
                (H.chat.tab === "gl" && S.place === "gl"));
        if (want && want !== S.place && auto && H.chat.tab !== want) S.inst.tab(want);
        S.place = want;
        const back = () => {
            const l = box.querySelector(".cy-chat-l");
            if (!l || !sv || !l.clientHeight) return;
            l.scrollTop = sv.end ? l.scrollHeight : sv.top;
        };
        const moved = box.parentNode !== par0;
        if (moved) back();
        S.inst.render();
        S.inst.size();
        if (moved) {
            back();
            (root.requestAnimationFrame || setTimeout)(back);
        }
        if (root.LGDm) root.LGDm.place();
    }
    function floatEl() {
        if (S.fl) return S.fl;
        const fl = D().createElement("div");
        fl.className = "co-float";
        fl.hidden = true;
        D().body.appendChild(fl);
        S.fl = fl;
        return fl;
    }

    root.LGChatOne = {
        init,
        on,
        dock,
        place,
        onFeed,
        enterFeed,
        sync,
        resync,
        state: () => H.chat,
        rooms,
        svc: () => V.on,
        tabsReset: () => {
            if (S.inst) S.inst.tabsReset();
        },
        size: () => {
            if (S.inst) S.inst.size();
        },
    };
})(typeof self !== "undefined" ? self : this);
