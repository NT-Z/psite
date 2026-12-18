(() => {
  "use strict";
  const DISCORD_ID = "761278809567657996";
  const LANYARD_SOCKET = "wss://api.lanyard.rest/socket";
  const LANYARD_REST = `https://api.lanyard.rest/v1/users/${DISCORD_ID}`;
  // Unavatar resolves public social profile pictures automatically.
  const profiles = {
    discord: {label:"DISCORD PROFILE",name:"Zain",handle:"@z41n.01",bio:"My Discord profile and live activity.",url:`https://discord.com/users/${DISCORD_ID}`,button:"View Discord profile",avatar:null,stats:[["—","STATUS"],["—","PLATFORM"],["LIVE","PRESENCE"]]},
    tiktok: {label:"TIKTOK PROFILE",name:"Zain Abid",handle:"@za1n.abid",bio:"TikTok profile. Follow along for my videos.",url:"https://www.tiktok.com/@za1n.abid",button:"View TikTok profile",avatar:"https://unavatar.io/tiktok/za1n.abid?ttl=24h",stats:[["—","FOLLOWERS"],["—","LIKES"],["—","VIDEOS"]]},
    instagram: {label:"INSTAGRAM PROFILE",name:"Zain Abid",handle:"@zain.abid0",bio:"Instagram profile. Find me over there.",url:"https://www.instagram.com/zain.abid0/",button:"View Instagram profile",avatar:"https://unavatar.io/instagram/zain.abid0?ttl=24h",stats:[["—","FOLLOWERS"],["—","FOLLOWING"],["—","POSTS"]]},
    linkedin: {label:"LINKEDIN PROFILE",name:"Zain Abid",handle:"/in/zainabid01",bio:"Connect with me professionally on LinkedIn.",url:"https://www.linkedin.com/in/zainabid01/",button:"View LinkedIn profile",avatar:"https://unavatar.io/linkedin/user:zainabid01?ttl=24h",stats:[["—","CONNECTIONS"],["—","FOLLOWERS"],["—","UPDATES"]]},
    github: {label:"GITHUB PROFILE",name:"NT-Z",handle:"@NT-Z",bio:"Projects, experiments and things I'm building.",url:"https://github.com/NT-Z",button:"View GitHub profile",avatar:null,stats:[["—","REPOSITORIES"],["—","FOLLOWERS"],["—","GISTS"]]}
  };
  const $ = id => document.getElementById(id);
  let selected = "discord", presence = null, socket = null, heartbeat = null, reconnectTimer = null, progressTimer = null;

  function setOneAvatar(imgId, fallbackId, url) {
    const img = $(imgId), fallback = $(fallbackId);
    img.onerror = () => { img.hidden = true; fallback.hidden = false; };
    img.removeAttribute("src");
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
  function setAvatar(url) {
    setOneAvatar("profile-avatar-img", "profile-avatar-fallback", url);
    setOneAvatar("hero-avatar-img", "hero-avatar", url);
  }
  async function loadGitHubProfile() {
    try {
      const response = await fetch("https://api.github.com/users/NT-Z");
      if (!response.ok) return;
      const data = await response.json();
      const github = profiles.github;
      github.avatar = data.avatar_url || null;
      github.stats = [
        [String(data.public_repos ?? "—"), "REPOSITORIES"],
        [String(data.followers ?? "—"), "FOLLOWERS"],
        [String(data.public_gists ?? "—"), "GISTS"]
      ];
      if (selected === "github") selectPlatform("github");
    } catch (error) {
      console.warn("GitHub profile could not be loaded", error);
    }
  }
  function setStatus(status) {
    const names = {online:"ONLINE",idle:"IDLE",dnd:"DO NOT DISTURB",offline:"OFFLINE"};
    $("status-label").textContent = names[status] || "UNKNOWN";
    $("profile-live").className = "profile-live " + (status || "");
  }
  function formatTime(ms) {
    const seconds = Math.max(0, Math.floor(ms/1000));
    return `${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,"0")}`;
  }
  function stopProgress() { if (progressTimer) clearInterval(progressTimer); progressTimer = null; }
  function showNoSpotify() {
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
    // Keep Discord presence live in the activity panel, but do not overwrite
    // whichever social profile the visitor currently has selected.
    if (selected === "discord") {
      const avatar = user.avatar ? `https://cdn.discordapp.com/avatars/${user.id}/${user.avatar}.${user.avatar.startsWith("a_")?"gif":"png"}?size=256` : "";
      setAvatar(avatar);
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
  function connectSocket() {
    try {
      socket = new WebSocket(LANYARD_SOCKET);
      socket.onmessage = event => {
        let msg; try { msg = JSON.parse(event.data); } catch { return; }
        if (msg.op === 1) {
          clearInterval(heartbeat);
          heartbeat = setInterval(() => { if(socket?.readyState===WebSocket.OPEN) socket.send(JSON.stringify({op:3})); }, msg.d.heartbeat_interval);
          socket.send(JSON.stringify({op:2,d:{subscribe_to_id:DISCORD_ID}}));
        } else if (msg.t === "INIT_STATE" || msg.t === "PRESENCE_UPDATE") renderDiscord(msg.d);
      };
      socket.onclose = () => { clearInterval(heartbeat); reconnectTimer = setTimeout(connectSocket,5000); };
      socket.onerror = () => socket.close();
    } catch(e) { console.warn("Lanyard socket unavailable",e); }
  }
  async function fetchPresence() {
    try {
      const response = await fetch(LANYARD_REST,{cache:"no-store"});
      const json = await response.json();
      if (json.success && json.data && !presence) renderDiscord(json.data);
    } catch(e) { $("status-label").textContent = "UNAVAILABLE"; }
  }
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
    if (key !== "discord") setAvatar(p.avatar);
    $("profile-bio").textContent = p.bio;
    $("visit-link").href = p.url; $("visit-link").innerHTML = `${p.button} <span>↗</span>`;
    p.stats.forEach((s,i)=>{$(`stat-${["one","two","three"][i]}`).textContent=s[0];$(`stat-${["one","two","three"][i]}-label`).textContent=s[1];});
    $("profile-live").className = "profile-live";
    $("status-label").textContent = key === "discord" ? "CONNECTING" : "PROFILE";
    if (key === "discord") {
      $("profile-bio").textContent = "My Discord profile and live activity.";
      if (presence) renderDiscord(presence); else fetchPresence();
    } else {
      stopProgress();
      $("spotify-content").hidden = true;
      $("activity-empty").hidden = false;
      $("activity-empty").querySelector("strong").textContent = "Platform profile";
      $("activity-empty").querySelector("p").textContent = "Live statistics depend on each platform's API permissions. Visit the profile to see the latest information.";
      $("activity-heading-text").textContent = "PROFILE PREVIEW";
      $("last-updated").textContent = "PUBLIC PROFILE";
    }
    const panel = $("profile-panel");
    panel.animate([{opacity:.55,transform:"translateY(5px)"},{opacity:1,transform:"translateY(0)"}],{duration:260,easing:"ease-out"});
  }
  document.querySelectorAll(".platform-tab").forEach(btn => btn.addEventListener("click",()=>selectPlatform(btn.dataset.platform)));
  $("year").textContent = new Date().getFullYear();
  fetchPresence(); connectSocket(); loadGitHubProfile();
  window.addEventListener("beforeunload",()=>{clearInterval(heartbeat);clearInterval(progressTimer);clearTimeout(reconnectTimer);socket?.close();});
})();