const { validHash, findSermon, photoUrl, allowedPoster, fetchPoster } = require("../../lib/sermon-share");

module.exports = async function handler(req, res) {
    const hash = String(req.query && req.query.hash || "").trim().toLowerCase();
    res.setHeader("X-Content-Type-Options", "nosniff");
    try {
        if (!validHash(hash)) { res.statusCode = 404; return res.end("Not found"); }
        const match = await findSermon(hash);
        const url = photoUrl(match);
        if (!allowedPoster(url)) { res.statusCode = 404; return res.end("Poster not available"); }
        const { bytes, type } = await fetchPoster(url);
        res.setHeader("Content-Type", type);
        res.setHeader("Content-Length", bytes.length);
        res.setHeader("Cache-Control", "public, max-age=300, s-maxage=900, stale-while-revalidate=3600");
        res.statusCode = 200;
        return res.end(bytes);
    } catch {
        res.statusCode = 502;
        res.setHeader("Cache-Control", "no-store");
        return res.end("Poster temporarily unavailable");
    }
};
