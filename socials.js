/* ============================================================
   EDIT THIS: fill in your usernames. Leave a field empty ("")
   to hide that feed. None of these APIs need a key.
   ============================================================ */
const SOCIALS = {
    github:   "",                 // e.g. "zainabid"
    bluesky:  "",                 // e.g. "zain.bsky.social"
    mastodon: { instance: "", user: "" },   // e.g. { instance: "mastodon.social", user: "zain" }

    // Plain links (no live data): add as many as you like
    links: [
        { name: "TikTok",    url: "https://www.tiktok.com/@za1n.abid" },
        { name: "Instagram", url: "https://www.instagram.com/zain.abid0/" },
        { name: "LinkedIn",  url: "https://www.linkedin.com/in/zainabid01" },
        // { name: "YouTube", url: "https://youtube.com/@yourname" },
    ]
};

const feed = document.getElementById("feed");
document.getElementById("year").textContent = new Date().getFullYear();

// Build DOM safely (textContent only, so third-party content can't inject HTML)
function el(tag, props = {}, ...kids) {
    const n = document.createElement(tag);
    Object.assign(n, props);
    kids.forEach(k => n.append(k));
    return n;
}
async function getJSON(url) {
    const r = await fetch(url);
    if (!r.ok) throw new Error(r.status);
    return r.json();
}
function card(avatar, name, meta, items, wide) {
    const head = el("header", {},
        avatar ? el("img", { className: "avatar", src: avatar, alt: "", loading: "lazy" }) : "",
        el("div", {}, el("h3", { textContent: name }), el("p", { className: "meta", textContent: meta })));
    const list = el("ul", {}, ...items.map(i =>
        el("li", {}, el("a", { href: i.url, target: "_blank", rel: "noopener", textContent: i.title }),
            i.text ? el("p", { textContent: i.text }) : "")));
    return el("article", { className: "feed-item" + (wide ? " wide" : "") }, head, list);
}
const plain = html => new DOMParser().parseFromString(html, "text/html").body.textContent.trim();
const short = (s, n = 140) => s.length > n ? s.slice(0, n) + "…" : s;

async function loadGitHub(u) {
    const [p, repos] = await Promise.all([
        getJSON(`https://api.github.com/users/${u}`),
        getJSON(`https://api.github.com/users/${u}/repos?sort=updated&per_page=5`)
    ]);
    return card(p.avatar_url, p.name || p.login,
        `GitHub · ${p.public_repos} repos · ${p.followers} followers`,
        repos.map(r => ({ title: r.name, url: r.html_url, text: r.description || r.language || "" })), true);
}
async function loadBluesky(h) {
    const [p, f] = await Promise.all([
        getJSON(`https://public.api.bsky.app/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(h)}`),
        getJSON(`https://public.api.bsky.app/xrpc/app.bsky.feed.getAuthorFeed?actor=${encodeURIComponent(h)}&limit=4&filter=posts_no_replies`)
    ]);
    return card(p.avatar, p.displayName || p.handle,
        `Bluesky · ${p.followersCount} followers · ${p.postsCount} posts`,
        f.feed.map(x => ({
            title: new Date(x.post.record.createdAt).toLocaleDateString(),
            url: `https://bsky.app/profile/${p.handle}/post/${x.post.uri.split("/").pop()}`,
            text: short(x.post.record.text || "")
        })));
}
async function loadMastodon({ instance, user }) {
    const base = `https://${instance}/api/v1`;
    const a = await getJSON(`${base}/accounts/lookup?acct=${encodeURIComponent(user)}`);
    const s = await getJSON(`${base}/accounts/${a.id}/statuses?limit=4&exclude_replies=true&exclude_reblogs=true`);
    return card(a.avatar, a.display_name || a.username,
        `Mastodon · ${a.followers_count} followers`,
        s.map(x => ({ title: new Date(x.created_at).toLocaleDateString(), url: x.url, text: short(plain(x.content)) })));
}

(async function init() {
    const links = document.getElementById("social-links");
    SOCIALS.links.forEach(l => links.append(el("a", { href: l.url, target: "_blank", rel: "noopener", textContent: l.name })));

    const jobs = [];
    if (SOCIALS.github) jobs.push(["GitHub", loadGitHub(SOCIALS.github)]);
    if (SOCIALS.bluesky) jobs.push(["Bluesky", loadBluesky(SOCIALS.bluesky)]);
    if (SOCIALS.mastodon.instance && SOCIALS.mastodon.user) jobs.push(["Mastodon", loadMastodon(SOCIALS.mastodon)]);

    if (!jobs.length) {
        feed.append(el("p", { className: "status", textContent: "No accounts connected yet. Add usernames in js/socials.js." }));
        return;
    }
    feed.append(el("p", { className: "status", textContent: "Loading…" }));
    const results = await Promise.allSettled(jobs.map(j => j[1]));
    feed.textContent = "";
    results.forEach((r, i) => feed.append(r.status === "fulfilled" ? r.value
        : el("p", { className: "status", textContent: `Couldn't load ${jobs[i][0]} right now.` })));
})();
