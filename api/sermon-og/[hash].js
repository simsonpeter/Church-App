/**
 * Dynamic Open Graph image (1200×630) for sermon share links.
 * Branded card only — uploaded photos are used directly as og:image by /api/share
 * (never mixed onto this card).
 * Node.js runtime + @vercel/og.
 */
const { findSermon } = require("../../lib/sermon-share");

function trunc(s, max) {
    const t = String(s || "").trim();
    if (t.length <= max) {
        return t;
    }
    return t.slice(0, max - 1) + "…";
}

function buildCardElement(React, title, subtitle, metaLine) {
    return React.createElement(
        "div",
        {
            style: {
                width: "100%",
                height: "100%",
                display: "flex",
                flexDirection: "column",
                justifyContent: "space-between",
                background: "linear-gradient(145deg, #4f0b0b 0%, #8d1f1f 48%, #c74b4b 100%)",
                color: "#fff7f7",
                padding: 48,
                fontFamily: '"Noto Sans Tamil","DM Sans",system-ui,sans-serif',
            },
        },
        React.createElement(
            "div",
            {
                style: {
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                },
            },
            React.createElement(
                "div",
                {
                    style: {
                        fontSize: 34,
                        fontWeight: 800,
                        letterSpacing: 2,
                        color: "#ffe8e8",
                    },
                },
                "NEW JERUSALEM CHURCH BELGIUM"
            ),
            React.createElement(
                "div",
                {
                    style: {
                        fontSize: 28,
                        fontWeight: 700,
                        color: "#ffffff",
                        opacity: 0.95,
                    },
                },
                "▶ Sermon"
            )
        ),
        React.createElement(
            "div",
            {
                style: {
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "center",
                    gap: 22,
                    paddingTop: 8,
                },
            },
            React.createElement(
                "div",
                {
                    style: {
                        fontSize: 54,
                        fontWeight: 700,
                        lineHeight: 1.12,
                        maxHeight: 230,
                        overflow: "hidden",
                    },
                },
                title
            ),
            subtitle
                ? React.createElement(
                      "div",
                      {
                          style: {
                              fontSize: 34,
                              color: "#ffe2e2",
                              lineHeight: 1.22,
                              maxHeight: 130,
                              overflow: "hidden",
                              fontWeight: 500,
                          },
                      },
                      subtitle
                  )
                : null
        ),
        React.createElement(
            "div",
            {
                style: {
                    fontSize: 26,
                    color: "rgba(255,255,255,0.88)",
                    borderTop: "1px solid rgba(255,255,255,0.22)",
                    paddingTop: 22,
                    fontWeight: 500,
                },
            },
            metaLine
        )
    );
}

module.exports = async function handler(req, res) {
    const hash = String((req.query && req.query.hash) || "").trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(hash)) {
        res.statusCode = 404;
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.end("Not found");
        return;
    }

    const [{ ImageResponse }, reactMod] = await Promise.all([
        import("@vercel/og"),
        import("react"),
    ]);
    const React = reactMod.default && reactMod.default.createElement
        ? reactMod.default
        : reactMod;

    const match = await findSermon(hash);
    const title = trunc(match ? String(match.title || "").trim() : "Sermon", 140) || "Sermon";
    const subtitle = trunc(match ? String(match.subtitle || "").trim() : "", 200);
    const speaker = match ? String(match.speaker || "").trim() : "";
    const dateStr = match && match.date ? String(match.date).trim() : "";
    const metaParts = [];
    if (dateStr) {
        metaParts.push(dateStr);
    }
    if (speaker) {
        metaParts.push("Speaker: " + speaker);
    }
    const metaLine = metaParts.length ? metaParts.join(" · ") : "NJC Belgium · Open in the app to listen";

    const opts = {
        width: 1200,
        height: 630,
        emoji: "noto",
        headers: {
            "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=604800",
        },
    };

    try {
        const imageResponse = new ImageResponse(
            buildCardElement(React, title, subtitle, metaLine),
            opts
        );
        const buf = Buffer.from(await imageResponse.arrayBuffer());
        res.statusCode = 200;
        res.setHeader("Content-Type", "image/png");
        res.setHeader("Cache-Control", "public, s-maxage=86400, stale-while-revalidate=604800");
        res.end(buf);
    } catch (eRender) {
        res.statusCode = 500;
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        res.end("Image render error");
    }
};
