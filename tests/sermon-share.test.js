const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { shareHash, allowedPoster, fetchPoster } = require("../lib/sermon-share");
const landing = require("../api/share/[hash]");
const poster = require("../api/sermon-poster/[hash]");
const sermon = {
    title: "பெத்லகேம் என்னும் தாவீதின் ஊர்", subtitle: "Bethlehem, the City of David",
    speaker: "Simson", date: "2026-12-25",
    audioUrl: "https://pub-f24af4fe0ebd414e8492055de93055de.r2.dev/Bethlehem%2C%20the%20City%20of%20David.m4a",
    photoUrl: "https://pub-f24af4fe0ebd414e8492055de93055de.r2.dev/poster.png"
};
const hash = shareHash(sermon.audioUrl);
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a0zwAAAAASUVORK5CYII=", "base64");
function response() {
    return { headers: {}, setHeader(k,v) { this.headers[k] = v; }, end(body) { this.body = body; } };
}
test("landing contains crawler-readable sermon-specific Open Graph metadata", async () => {
    const old = global.fetch;
    global.fetch = async url => new Response(JSON.stringify(String(url).includes("github") ? [sermon] : []));
    try {
        const res = response();
        await landing({ query: { hash }, headers: {} }, res);
        assert.equal(res.statusCode, 200);
        assert.match(res.body, /பெத்லகேம்/);
        assert.match(res.body, /Pastor Simson/);
        assert.match(res.body, /2026-12-25/);
        assert.ok(res.body.includes('property="og:image" content="https://njcapp.vercel.app/api/sermon-poster/' + hash));
        assert.ok(res.body.includes("/#sermons?s=" + hash));
        const unknown = response();
        await landing({query:{hash:"0".repeat(64)},headers:{}},unknown);
        assert.equal(unknown.statusCode,404);
    } finally { global.fetch = old; }
});
test("poster endpoint returns the actual uploaded image bytes and image MIME", async () => {
    const old = global.fetch;
    global.fetch = async url => String(url) === sermon.photoUrl
        ? new Response(png, { headers: { "content-type": "application/octet-stream" } })
        : new Response(JSON.stringify(String(url).includes("github") ? [sermon] : []));
    try {
        const res = response();
        await poster({ query: { hash } }, res);
        assert.equal(res.statusCode, 200);
        assert.equal(res.headers["Content-Type"], "image/png");
        assert.deepEqual(res.body, png);
    } finally { global.fetch = old; }
});
test("poster proxy rejects untrusted or redirected hosts", async () => {
    assert.equal(allowedPoster("https://127.0.0.1/a.png"),false);
    assert.equal(allowedPoster("https://i.ibb.co.evil.example/a.png"),false);
    assert.equal(allowedPoster("https://i.ibb.co:444/a.png"),false);
    const old = global.fetch;
    global.fetch = async () => new Response(null,{status:302,headers:{location:"https://127.0.0.1/a.png"}});
    try { await assert.rejects(fetchPoster(sermon.photoUrl),/Unsupported/); }
    finally { global.fetch=old; }
});
const source = fs.readFileSync(path.join(__dirname,"../sermons-page.js"),"utf8");
const shareCode = source.slice(source.indexOf("            function runSermonShare()"),source.indexOf("            function tryOpenSermonFromHash()"));
function simulate({ supported = true, pending = false, reject = false, image = true } = {}) {
    const calls = [];
    const state = {pending,blob:image?new Blob([png],{type:"image/png"}):null,url:"https://njcapp.vercel.app/share/sermon/"+hash};
    const context = {
        File, Promise, currentSermon:sermon, playerShareBtn:{disabled:false}, latestSermonsCard:null,
        sermonShareInProgress:false, isSignedInUser:()=>true, prepareSermonShare:()=>state,
        pickSermonDisplayFields:s=>s, toPlayerDateLine:()=>sermon.date,
        T:(_,fallback)=>fallback, getSermonPhotoUrl:s=>s.photoUrl,
        guessSermonPhotoFileName:()=>"njc-sermon.png",
        canShareFilesPayload:()=>supported, syncSermonShareButton:()=>{},
        showSermonShareFeedback:(k,msg)=>calls.push(["feedback",msg]),
        downloadSermonShareBlob:()=>calls.push(["download"]),
        copyTextToClipboard:caption=>{calls.push(["copy",caption]);return Promise.resolve();},
        navigator:{share:payload=>{calls.push(["share",payload]);return reject?Promise.reject(new Error("unsupported")):Promise.resolve();}}
    };
    vm.createContext(context);
    vm.runInContext(shareCode+"\nrunSermonShare();",context);
    return {calls,state};
}
test("WhatsApp-compatible image + caption is handed to native share synchronously", () => {
    const {calls} = simulate();
    const [kind,payload] = calls[0];
    assert.equal(kind,"share");
    assert.equal(payload.files[0].type,"image/png");
    assert.match(payload.text,/Pastor Simson/);
    assert.match(payload.text,/2026-12-25/);
    assert.ok(payload.text.includes(sermon.title));
    assert.equal(payload.text.split("https://").length,2);
    assert.equal(payload.url,undefined);
});
test("pending poster waits for another tap; no text-only share", () => {
    const {calls,state} = simulate({pending:true});
    assert.equal(state.requested,true);
    assert.equal(calls.some(c=>c[0]==="share"),false);
});
test("unsupported file sharing downloads actual poster and copies caption", async () => {
    const {calls} = simulate({supported:false});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(calls.some(c=>c[0]==="share"),false);
    assert.equal(calls.some(c=>c[0]==="download"),true);
    assert.equal(calls.some(c=>c[0]==="copy"),true);
});
test("native file-share failure never silently drops the poster", async () => {
    const {calls} = simulate({reject:true});
    await new Promise(resolve=>setImmediate(resolve));
    assert.equal(calls.filter(c=>c[0]==="share").length,1);
    assert.equal(calls.some(c=>c[0]==="download"),true);
    assert.equal(calls.some(c=>c[0]==="copy"),true);
});
