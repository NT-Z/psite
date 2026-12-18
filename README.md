# Zain Abid — Social Hub

A static, responsive personal social hub designed for GitHub Pages.

## Install into your existing `NT-Z/psite` repository

1. Download and unzip this project.
2. Copy `index.html`, `styles.css`, and the `js/` folder into the root of your repository, replacing the old files with the same names.
3. Commit and push to the `main` branch.
4. Wait for GitHub Pages to redeploy, then visit https://zainabid.site.

Your existing `CNAME`, `about.html`, `suport.html`, `css/`, and `images/` files are not included in this replacement and can remain in the repository.

## Discord / Spotify

The Discord card uses Lanyard's public REST API as a fallback and its WebSocket for live updates. No API key is needed. Your Discord ID is configured in `js/socials.js`.

For Spotify to appear:
- Keep the Lanyard bot server joined.
- Enable Discord Activity Status.
- Enable Spotify as a connected service / activity-sharing option in Discord.
- Have Spotify activity visible on your Discord profile.

The page displays your live Discord status and Spotify track, artist, album art, elapsed time and track progress when Lanyard reports them.

## Social profiles

Configured links:
- TikTok: https://www.tiktok.com/@za1n.abid
- Instagram: https://www.instagram.com/zain.abid0/
- LinkedIn: https://www.linkedin.com/in/zainabid01/
- Discord: https://discord.com/users/761278809567657996
- GitHub: https://github.com/NT-Z

## Statistics and profile bios

This version deliberately does not invent follower counts, likes, or bios. TikTok and Instagram restrict public statistics through their official APIs, and LinkedIn profile data is also restricted. The profile cards link directly to your accounts. Add your own bio text in `js/socials.js` when you want to customise it.

## Notes

- No backend or API key is required for the Discord presence integration.
- GitHub Pages hosting remains free.
- The Google Fonts import is optional; the site falls back to system fonts if unavailable.


## Social profile pictures
Discord and GitHub profile pictures load automatically. TikTok, Instagram and LinkedIn do not provide a dependable unrestricted public profile-photo endpoint, so add your own images:
- `images/social/tiktok.jpg`
- `images/social/instagram.jpg`
- `images/social/linkedin.jpg`

Use square images. The website will show a letter fallback until each image is added.


### Automatic social profile pictures

TikTok, Instagram and LinkedIn avatars are fetched automatically using [Unavatar](https://unavatar.io). No local image uploads or API keys are needed. The free tier allows 25 anonymous requests per day per IP, and requires the Unavatar attribution link included in the footer. Avatar lookups are cached (this site requests a 24-hour TTL). If a provider cannot resolve a profile picture, the site falls back to the initials avatar. Discord continues to use Lanyard, and GitHub uses the official GitHub API.
