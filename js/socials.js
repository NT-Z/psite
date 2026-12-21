(() => {
  "use strict";
  const DISCORD_ID = "761278809567657996";
  const LANYARD_SOCKET = "wss://api.lanyard.rest/socket";
  const LANYARD_REST = `https://api.lanyard.rest/v1/users/${DISCORD_ID}`;
  // Use live providers first, then the last known photo if a request fails.
  const profiles = {
    discord: {label:"DISCORD PROFILE",name:"Zain",handle:"@z41n.01",bio:"My Discord profile and live activity.",url:`https://discord.com/users/${DISCORD_ID}`,button:"View Discord profile",avatar:null,stats:[["—","STATUS"],["—","PLATFORM"],["LIVE","PRESENCE"]]},
    tiktok: {label:"TIKTOK PROFILE",name:"Zain Abid",handle:"@za1n.abid",bio:"",url:"https://www.tiktok.com/@za1n.abid",button:"View TikTok profile",avatar:"https://unavatar.io/tiktok/za1n.abid?fallback=false"},
    instagram: {label:"INSTAGRAM PROFILE",name:"Zain Abid",handle:"@zain.abid0",bio:"",url:"https://www.instagram.com/zain.abid0/",button:"View Instagram profile",avatar:"https://raw.githubusercontent.com/NT-Z/psite/main/images/social/instagram.jpg"},
    linkedin: {label:"LINKEDIN PROFILE",name:"Zain Abid",handle:"/in/zainabid01",bio:"",url:"https://www.linkedin.com/in/zainabid01/",button:"View LinkedIn profile",avatar:"https://unavatar.io/linkedin/user:zainabid01?fallback=false"},
    github: {label:"GITHUB PROFILE",name:"NT-Z",handle:"@NT-Z",bio:"",url:"https://github.com/NT-Z",button:"View GitHub profile",avatar:"https://github.com/NT-Z.png?size=256"}
  };
  const $ = id => document.getElementById(id);
  let selected = "linkedin", presence = null, socket = null, heartbeat = null, reconnectTimer = null, progressTimer = null;

  // The page stylesheet sets display:grid on several hidden player elements.
  const style = document.createElement("style");
  style.textContent = "#profile-panel [hidden], .avatar-wrap [hidden] { display:none !important }";
  document.head.append(style);
  const liveBadge = document.querySelector(".activity-live-pill");
  const source = document.querySelector(".activity-footer span");
  $("album-art").onerror = () => {
    $("album-art").hidden = true;
    $("album-placeholder").hidden = false;
  };

  function setOneAvatar(imgId, fallbackId, url, backup) {
    const img = $(imgId), fallback = $(fallbackId);
    img.onerror = () => {
      if (backup && img.getAttribute("src") === url) {
        img.src = backup;
        return;
      }
      img.hidden = true;
      fallback.hidden = false;
    };
    if (url && img.getAttribute("src") === url && !img.hidden) return;
    if (url) {
      img.src = url;
      img.hidden = false;
      fallback.hidden = true;
    } else {
      img.removeAttribute("src");
      img.hidden = true;
      fallback.hidden = false;
    }
  }
  const fields = {
    tiktok: ['followers', 'following', 'likes', 'videos'],
    instagram: ['followers', 'posts'],
    github: ['followers', 'following', 'repositories', 'gists']
  };
  const snapshots = {
    tiktok: { name: 'ZAIN', bio: '16\n10:12', followers: 1836, following: 234, likes: 431, videos: 2, updated: '2026-12-18' },
    instagram: { name: 'ZAIN★', followers: 37, posts: 0, updated: '2026-12-18' },
    github: { name: 'Z4', followers: 0, following: 0, repositories: 2, gists: 0, updated: '2026-12-18' }
  };
  const metrics = document.createElement('aside');
  metrics.className = 'activity-card social-metrics';
  metrics.hidden = true;
  $('profile-panel').append(metrics);
  style.textContent += `
    #profile-bio { white-space:pre-line; overflow-wrap:anywhere; font-size:14px }
    .identity-copy { min-width:0; overflow-wrap:anywhere }
    #profile-panel[data-view] .profile-main { display:flex; flex-direction:column; justify-content:space-between; align-items:flex-start }
    #profile-panel[data-view] .profile-topline { width:100% }
    .social-metrics { justify-content:center; gap:18px; padding:24px; min-height:0 }
    .social-metrics h4 { margin:0; font-size:11px; color:#b8b2f6; letter-spacing:1.6px; text-transform:uppercase }
    .social-metrics dl { display:grid; grid-template-columns:repeat(2,minmax(0,1fr)); gap:20px; margin:0 }
    .social-metrics dl div { display:flex; flex-direction:column-reverse; border-top:1px solid var(--line); padding-top:12px; gap:4px }
    .social-metrics dt { font-size:13px; color:#b5bfd1; text-transform:capitalize }
    .social-metrics dd { font:600 clamp(23px,4vw,32px)/1.15 'Space Grotesk',sans-serif; margin:0; overflow-wrap:anywhere }
    .social-metrics small { color:#a1aec3; font-size:11px }
    .social-metrics p { margin:0; line-height:1.55; color:#c1c9d6; font-size:14px }
  `;
  function add(parent, tag, text) {
    const node = document.createElement(tag);
    node.textContent = text;
    parent.append(node);
    return node;
  }
  function showMetrics(key) {
    const data = snapshots[key];
    metrics.replaceChildren();
    $('profile-name').textContent = data?.name || profiles[key].name;
    $('profile-bio').textContent = data?.bio || '';
    $('profile-bio').hidden = !data?.bio;
    if (!data) {
      add(metrics, 'h4', 'LinkedIn');
      add(metrics, 'p', 'Visit my LinkedIn profile to see my experience and connect with me.');
      return;
    }
    add(metrics, 'h4', ({tiktok:'TikTok', instagram:'Instagram', github:'GitHub'})[key] + ' stats');
    const list = add(metrics, 'dl', '');
    for (const field of fields[key]) {
      if (!Number.isSafeInteger(data[field]) || data[field] < 0) continue;
      const item = add(list, 'div', '');
      add(item, 'dt', field);
      add(item, 'dd', data[field].toLocaleString('en-GB'));
    }
    const date = new Date(data.updated + 'T12:00:00Z');
    add(metrics, 'small', 'Updated ' + date.toLocaleDateString('en-GB', {day:'numeric', month:'short', year:'numeric', timeZone:'UTC'}));
  }
  async function loadProfiles() {
    try {
      const res = await fetch('https://raw.githubusercontent.com/NT-Z/psite/main/social-profiles.json');
      if (!res.ok) return;
      const data = await res.json();
      for (const key of ['tiktok', 'instagram']) {
        const row = data[key];
        if (!row || !fields[key].every(k => Number.isSafeInteger(row[k]) && row[k] >= 0)) continue;
        if (typeof row.updated !== 'string' || row.updated < snapshots[key].updated) continue;
        snapshots[key] = row;
        if (selected === key) showMetrics(key);
      }
    } catch { /* Keep the last verified profile snapshot. */ }
  }
  async function loadGitHubProfile() {
    try {
      const response = await fetch("https://api.github.com/users/NT-Z");
      if (!response.ok) return;
      const data = await response.json();
      const github = profiles.github;
      github.avatar = data.avatar_url || github.avatar;
      snapshots.github = {
        name: data.name || data.login, bio: data.bio, followers: data.followers,
        following: data.following, repositories: data.public_repos, gists: data.public_gists,
        updated: new Date().toISOString().slice(0,10)
      };
      if (selected === 'github') selectPlatform('github');
    } catch (error) {
      console.warn("GitHub profile could not be loaded", error);
    }
  }
  function setStatus(status) {
    const names = {online:"ONLINE",idle:"IDLE",dnd:"DO NOT DISTURB",offline:"OFFLINE"};
    $("status-label").textContent = names[status] || "UNKNOWN";
    document.querySelector(".profile-live").className = "profile-live " + (status || "");
  }
  function formatTime(ms) {
    const seconds = Math.max(0, Math.floor(ms/1000));
    return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`;
  }
  // Keep the timed lyric separate from the progress display and its live region.
  const player = $('spotify-content');
  const lyricBox = document.createElement('div');
  lyricBox.id = 'timed-lyrics';
  lyricBox.setAttribute('aria-live','off');
  lyricBox.hidden = true;
  const lines = ['previous','current','next'].map(name => {
    const line = document.createElement('span');
    line.className = name;
    lyricBox.append(line);
    return line;
  });
  player.append(lyricBox);
  style.textContent += `
    #spotify-content.with-lyrics{grid-template-columns:82px minmax(0,1fr);row-gap:10px}
    .with-lyrics .spotify-link{grid-column:1;align-self:center;margin:0;line-height:1.5;white-space:nowrap}
    #timed-lyrics{grid-column:2;min-width:0;text-align:center;align-self:center;margin:0 0 10px}
    #timed-lyrics span{display:block;font-size:11px;line-height:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;color:#a6b0cf;min-height:16px}
    #timed-lyrics .current{font-weight:700;font-size:14px;line-height:18px;min-height:36px;display:flex;align-items:center;justify-content:center;white-space:normal;overflow-wrap:anywhere;color:#bdeaff}
    @supports(background-clip:text){#timed-lyrics .current{background:linear-gradient(105deg,#dec0ff,#86f4ff);background-clip:text;color:transparent}}
    @media(max-width:560px){#spotify-content.with-lyrics{grid-template-columns:64px minmax(0,1fr)}#timed-lyrics{grid-column:1/-1;grid-row:3;margin:0}.with-lyrics .spotify-link{grid-column:1/-1;text-align:center;padding:5px;margin-bottom:8px}}
    @media(forced-colors:active){#timed-lyrics .current{color:CanvasText}}
  `;
  const lyricCache = new Map();
  let lyricKey = '', lyricTimer, lyricRequest, cues = [], cueIndex = -2;
  function clearLyrics() {
    clearTimeout(lyricTimer);
    lyricRequest?.abort();
    lyricRequest = null;
    lyricKey = '';
    cues = [];
    cueIndex = -2;
    lyricBox.hidden = true;
    player.classList.remove('with-lyrics');
    lines.forEach(el => el.textContent = '');
  }
  function parseLRC(text) {
    const rows = [];
    for (const row of text.split(/\r?\n/)) {
      const stamps = [...row.matchAll(/\[(\d+):(\d{2})(?:[.:](\d+))?\]/g)];
      const words = row.replace(/\[[\d.:]+\]/g,'').trim();
      for (const [,m,s,f] of stamps) {
        rows.push({at:60000*Number(m)+1000*Number(s)+Math.round(1000*Number('0.'+(f||'0'))),words});
      }
    }
    return rows.sort((a,b)=>a.at-b.at);
  }
  function syncLyrics(start,end) {
    clearTimeout(lyricTimer);
    const elapsed = Date.now()-start;
    if (elapsed>=end-start) return clearLyrics();
    if (!cues.length) return;
    let i=-1;
    while(i+1<cues.length && cues[i+1].at<=elapsed) i++;
    if (cueIndex!==i) {
      cueIndex=i;
      lines.forEach((el,j)=>el.textContent=cues[i+j-1]?.words || (j===1?'♪':''));
      lyricBox.hidden=false;
      player.classList.add('with-lyrics');
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
        lyricBox.animate([{opacity:.45,transform:'translateY(4px)'},{opacity:1,transform:'none'}],{duration:220});
      }
    }
    const next=Math.min(cues[i+1]?.at ?? Infinity,end-start);
    lyricTimer=setTimeout(()=>syncLyrics(start,end),Math.max(10,next-elapsed));
  }
  const norm = text => String(text||'').normalize('NFKC').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim();
  const baseTitle = title => norm(String(title).replace(/\s*[([](?:feat\.?|ft\.?)\s+.*$/i,''));
  async function startLyrics(track,start,end) {
    const artist = track.artist?.split(';')[0].trim();
    if (!artist || !track.song || end<=Date.now() || !(end>start)) return clearLyrics();
    const key = track.track_id || track.song+'|'+artist;
    if (key===lyricKey && cues.length) return syncLyrics(start,end);
    clearLyrics();
    lyricKey = key;
    if (lyricCache.has(key)) {
      cues = lyricCache.get(key);
      return syncLyrics(start,end);
    }
    const controller = new AbortController();
    lyricRequest = controller;
    const timeout=setTimeout(()=>controller.abort(),10000);
    try {
      const q=track.song+' '+artist;
      const res=await fetch('https://lrclib.net/api/search?'+new URLSearchParams({q}),{
        signal:controller.signal,referrerPolicy:'no-referrer',credentials:'omit'
      });
      if (!res.ok) return;
      const results=await res.json();
      if (controller.signal.aborted || lyricKey!==key) return;
      const length=(end-start)/1000;
      const candidates=results.filter(row=>row.syncedLyrics && !row.instrumental &&
        Math.abs(row.duration-length)<=2 && baseTitle(row.trackName)===baseTitle(track.song) &&
        (' '+norm(row.artistName)+' ').includes(' '+norm(artist)+' '));
      const rank=row=>(norm(row.trackName)===norm(track.song)?0:4)+Math.abs(row.duration-length);
      const found=candidates.sort((a,b)=>rank(a)-rank(b))[0];
      cues=found ? parseLRC(found.syncedLyrics) : [];
      if (lyricCache.size>=12) lyricCache.delete(lyricCache.keys().next().value);
      lyricCache.set(key,cues);
      syncLyrics(start,end);
    } catch { /* The player remains usable if a lyric request fails. */ }
    finally { clearTimeout(timeout); }
  }
  function stopProgress() { if (progressTimer) clearInterval(progressTimer); progressTimer = null; }
  function showNoSpotify() {
    clearLyrics();
    stopProgress();
    $("spotify-content").hidden = true;
    $("activity-empty").hidden = false;
    $("activity-heading-text").textContent = "DISCORD ACTIVITY";
  }
  function showSpotify(track) {
    $("spotify-content").hidden = false; $("activity-empty").hidden = true;
    $("activity-heading-text").textContent = "NOW PLAYING ON SPOTIFY";
    $("track-title").textContent = track.song || "Unknown track";
    $("track-artist").textContent = track.artist || "Unknown artist";
    $("track-album").textContent = track.album || "";
    if (track.album_art_url) { $("album-art").src = track.album_art_url; $("album-art").hidden = false; $("album-placeholder").hidden = true; }
    else { $("album-art").hidden = true; $("album-placeholder").hidden = false; }
    if (track.track_id) { $("spotify-link").href = `https://open.spotify.com/track/${encodeURIComponent(track.track_id)}`; $("spotify-link").hidden = false; }
    else $("spotify-link").hidden = true;
    const start = track.timestamps?.start || Date.now(), end = track.timestamps?.end || start;
    stopProgress();
    startLyrics(track,start,end);
    const update = () => {
      const now = Date.now(), duration = Math.max(0,end-start), elapsed = Math.max(0,Math.min(duration,now-start));
      $("progress-fill").style.width = duration ? `${elapsed/duration*100}%` : "0%";
      $("elapsed-time").textContent = formatTime(elapsed);
      $("duration-time").textContent = formatTime(duration);
    };
    update(); progressTimer = setInterval(update,1000);
  }
  function renderDiscord(data) {
    if (!data) return;
    presence = data;
    const user = data.discord_user || {};
    {
      const avatar = user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith("a_")?"gif":"png"}?size=256` : "";
      if (selected !== "discord") return;
      liveBadge.hidden = false;
      source.hidden = false;
      setOneAvatar("profile-avatar-img", "profile-avatar-fallback", avatar);
      const display = user.global_name || user.display_name || user.username || "Zain";
      $("profile-name").textContent = display;
      $("profile-handle").textContent = user.username ? `@${user.username}` : "@z41n.01";
      $("profile-bio").textContent = "My Discord profile and live activity.";
      setStatus(data.discord_status || "offline");
      $("stat-one").textContent = (data.discord_status || "offline").toUpperCase();
      $("stat-two").textContent = data.active_on_discord_desktop ? "Desktop" : data.active_on_discord_mobile ? "Mobile" : "—";
      $("stat-three").textContent = data.listening_to_spotify ? "Spotify" : (data.activities?.length ? "Active" : "—");
    }
    $("last-updated").textContent = "UPDATED " + new Date().toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
    if (data.listening_to_spotify && data.spotify) showSpotify(data.spotify);
    else {
      const game = (data.activities || []).find(a => a.type === 0);
      if (game) {
        showNoSpotify();
        $("activity-heading-text").textContent = "CURRENT ACTIVITY";
        $("activity-empty").querySelector("strong").textContent = game.name || "Playing a game";
        $("activity-empty").querySelector("p").textContent = game.details || "Discord activity detected.";
      } else {
        showNoSpotify();
        $("activity-empty").querySelector("strong").textContent = "Nothing playing right now";
        $("activity-empty").querySelector("p").textContent = "Your current Discord activity will appear here when available.";
      }
    }
  }
  let subscribed = false;
  function connectSocket() {
    try {
      socket = new WebSocket(LANYARD_SOCKET);
      socket.onmessage = event => {
        let msg; try { msg = JSON.parse(event.data); } catch { return; }
        if (msg.op === 1) {
          clearInterval(heartbeat);
          heartbeat = setInterval(() => { if(socket?.readyState===WebSocket.OPEN) socket.send(JSON.stringify({op:3})); }, msg.d.heartbeat_interval);
          socket.send(JSON.stringify({op:2,d:{subscribe_to_id:DISCORD_ID}}));
        } else if (msg.t === "INIT_STATE" || msg.t === "PRESENCE_UPDATE") { subscribed = true; renderDiscord(msg.d); }
      };
      socket.onclose = () => { subscribed = false; clearInterval(heartbeat); reconnectTimer = setTimeout(connectSocket,5000); };
      socket.onerror = () => socket.close();
    } catch(e) { console.warn("Lanyard socket unavailable",e); }
  }
  let pending = false;
  function waiting(failed = false) {
    if (selected !== "discord") return;
    showNoSpotify();
    liveBadge.hidden = true;
    $("status-label").textContent = failed ? "UNAVAILABLE" : "CONNECTING";
    $("activity-empty").querySelector("strong").textContent = failed ? "Activity unavailable" : "Checking Discord…";
    $("activity-empty").querySelector("p").textContent = failed ? "Trying again shortly." : "";
    $("last-updated").textContent = failed ? "RETRYING" : "WAITING FOR DATA";
    for (const id of ["stat-one","stat-two","stat-three"]) $(id).textContent = "—";
  }
  async function fetchPresence() {
    if (pending) return;
    pending = true;
    const previous = presence;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    let data;
    try {
      const response = await fetch(LANYARD_REST,{cache:"no-store", signal:controller.signal});
      const json = await response.json();
      if (response.ok && json.success) data = json.data;
    } catch (error) {
      console.warn("Lanyard request failed",error);
    } finally {
      clearTimeout(timeout);
      pending = false;
    }
    // A newer WebSocket event wins over a slow HTTP response.
    if (previous !== presence) return;
    if (data) renderDiscord(data);
    else if (!presence || !subscribed) {
      presence = null;
      waiting(true);
    }
  }
  let linkedInRefresh;
  function selectPlatform(key) {
    selected = key;
    document.querySelectorAll(".platform-tab").forEach(btn => {
      const active = btn.dataset.platform === key;
      btn.classList.toggle("selected",active); btn.setAttribute("aria-selected",String(active));
    });
    const p = profiles[key];
    $("platform-label").textContent = p.label;
    $("profile-name").textContent = p.name;
    $("profile-handle").textContent = p.handle;
    const backup = ["instagram", "tiktok", "linkedin"].includes(key)
      ? "images/social/" + key + ".jpg" : null;
    // Use one shared LinkedIn image URL per UTC day instead of a long-lived cached URL.
    const day = new Date().toISOString().slice(0,10).replaceAll("-", "");
    const avatar = key === "linkedin" ? p.avatar + "&v=" + day : p.avatar;
    const fallback = key === "linkedin" ? backup + "?v=" + day : backup;
    if (key === "linkedin") {
      // Show the saved photo immediately while the daily image loads.
      if (linkedInRefresh?.src !== avatar) {
        const fresh = linkedInRefresh = new Image();
        fresh.onload = () => {
          if (fresh !== linkedInRefresh) return;
          setOneAvatar("hero-avatar-img", "hero-avatar", avatar, fallback);
          if (selected === "linkedin") setOneAvatar("profile-avatar-img", "profile-avatar-fallback", avatar, fallback);
        };
        fresh.src = avatar;
      }
      const photo = linkedInRefresh.naturalWidth ? avatar : fallback;
      setOneAvatar("hero-avatar-img", "hero-avatar", photo, photo === avatar ? fallback : null);
      setOneAvatar("profile-avatar-img", "profile-avatar-fallback", photo, photo === avatar ? fallback : null);
    } else {
      setOneAvatar("profile-avatar-img", "profile-avatar-fallback", avatar, fallback);
    }
    liveBadge.hidden = true;
    source.hidden = key !== "discord";
    $("profile-bio").textContent = p.bio;
    $("visit-link").href = p.url; $("visit-link").innerHTML = `${p.button} <span>↗</span>`;
    const discord = key === 'discord';
    $('profile-bio').hidden = false;
    $('stats-grid').hidden = !discord;
    $('activity-card').hidden = !discord;
    metrics.hidden = discord;
    $('profile-panel').toggleAttribute('data-view', !discord);
    if (discord) p.stats.forEach((s,i)=>{$(`stat-${["one","two","three"][i]}`).textContent=s[0];$(`stat-${["one","two","three"][i]}-label`).textContent=s[1];});
    document.querySelector(".profile-live").className = "profile-live";
    $("status-label").textContent = key === "discord" ? "CONNECTING" : "PROFILE";
    if (key === "discord") {
      $("profile-bio").textContent = "My Discord profile and live activity.";
      if (presence) renderDiscord(presence); else { waiting(); fetchPresence(); }
    } else {
      stopProgress();
      clearLyrics();
      $("spotify-content").hidden = true;
      showMetrics(key);
    }
    const panel = $("profile-panel");
    panel.animate([{opacity:.55,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],{duration:260,easing:"ease-out"});
  }
  document.querySelectorAll(".platform-tab").forEach(btn => btn.addEventListener("click",()=>selectPlatform(btn.dataset.platform)));
  $("year").textContent = new Date().getFullYear();
  selectPlatform(selected);
  setInterval(() => {
    if (!document.hidden && !subscribed) fetchPresence();
  }, 15000);
  document.addEventListener("visibilitychange", () => {
    if (!document.hidden) fetchPresence();
  });
  fetchPresence(); connectSocket(); loadGitHubProfile(); loadProfiles();
  window.addEventListener("beforeunload",()=>{clearInterval(heartbeat);clearInterval(progressTimer);clearTimeout(reconnectTimer);socket?.close();});
})();
