const crypto = require("node:crypto");

const SOURCES = [
    "https://raw.githubusercontent.com/simsonpeter/njcbelgium/refs/heads/main/sermons.json",
    "https://mantledb.sh/v2/njc-belgium-admin-sermons/entries"
];
const MAX_POSTER_BYTES = 4 * 1024 * 1024;
const SITE_ORIGIN = "https://njcapp.vercel.app";
function validHash(hash) { return /^[a-f0-9]{64}$/.test(hash); }
function shareHash(url) { return crypto.createHash("sha256").update(String(url).trim()).digest("hex"); }
function photoUrl(item) {
    const raw = String(item && (item.photoUrl || item.coverImageUrl || item.imageUrl) || "").trim();
    try {
        const url = new URL(raw);
        return url.protocol === "https:" && !url.username && !url.password ? url.href : "";
    } catch { return ""; }
}
// Only the existing public poster providers may be fetched server-side.
function allowedPoster(url) {
    try {
        const u = new URL(url);
        return u.protocol === "https:" && !u.username && !u.password && !u.port &&
            (u.hostname === "i.ibb.co" ||
             u.hostname === "pub-f24af4fe0ebd414e8492055de93055de.r2.dev" ||
             (u.hostname === "archive.org" && u.pathname.startsWith("/download/")) ||
             (/^ia\d+(?:\.us)?\.archive\.org$/.test(u.hostname) && /^\/\d+\/items\//.test(u.pathname)));
    } catch { return false; }
}
async function loadSource(url) {
    try {
        const r = await fetch(url, { signal: AbortSignal.timeout(4500) });
        if (!r.ok) return [];
        const j = await r.json();
        return Array.isArray(j) ? j : Array.isArray(j && j.entries) ? j.entries : [];
    } catch { return []; }
}
async function findSermon(hash) {
    if (!validHash(hash)) return null;
    const lists = await Promise.all(SOURCES.map(loadSource));
    return lists.flat().find(item => {
        if (!item || !item.title) return false;
        const audio = String(item.audioUrl || item.videoUrl || item.video || "").trim();
        return audio && shareHash(audio) === hash;
    }) || null;
}
function imageType(bytes) {
    if (bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]))) return "image/png";
    if (bytes.length > 3 && bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
    if (bytes.length > 12 && bytes.toString("ascii",0,4) === "RIFF" && bytes.toString("ascii",8,12) === "WEBP") return "image/webp";
    if (bytes.length > 6 && /^GIF8[79]a$/.test(bytes.toString("ascii",0,6))) return "image/gif";
    return "";
}
async function fetchPoster(url) {
    const signal = AbortSignal.timeout(7000);
    for (let hop = 0; hop < 4; hop++) {
        if (!allowedPoster(url)) throw new Error("Unsupported poster provider");
        const response = await fetch(url, { redirect: "manual", signal });
        if ([301,302,303,307,308].includes(response.status)) {
            const location = response.headers.get("location");
            if (response.body) await response.body.cancel();
            if (!location) throw new Error("Invalid redirect");
            url = new URL(location, url).href;
            continue;
        }
        if (!response.ok || !response.body) throw new Error("Poster unavailable");
        if (Number(response.headers.get("content-length")) > MAX_POSTER_BYTES) {
            await response.body.cancel();
            throw new Error("Poster too large");
        }
        const reader = response.body.getReader();
        const chunks = [];
        let size = 0;
        try {
            for (;;) {
                const { done, value } = await reader.read();
                if (done) break;
                size += value.byteLength;
                if (size > MAX_POSTER_BYTES) throw new Error("Poster too large");
                chunks.push(Buffer.from(value));
            }
        } catch (error) {
            await reader.cancel().catch(() => {});
            throw error;
        } finally { reader.releaseLock(); }
        const bytes = Buffer.concat(chunks);
        const type = imageType(bytes);
        if (!type) throw new Error("Not a supported image");
        return { bytes, type };
    }
    throw new Error("Too many redirects");
}
module.exports = { validHash, shareHash, findSermon, photoUrl, allowedPoster, fetchPoster, imageType, SITE_ORIGIN };
