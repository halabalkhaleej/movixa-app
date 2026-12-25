# MOVIXA operations notes

## Cold starts on the free host (open, not solved)

The app runs on a free Render instance that sleeps after ~15 idle minutes. A sleeping instance answers
the first request with HTTP 502 while the container boots, so a visitor arriving after a quiet spell
sees an error page instead of the site.

Current state: `.github/workflows/keepalive.yml` pings `/api/ping` on a five-minute schedule, and each
run pings every four minutes for twenty minutes so scheduler drift does not leave a gap. It is left in
place because it helps when it fires.

What is not proven: GitHub's scheduler did not fire a single scheduled keepalive run in the hour after
the workflow was created, so the 502 was still there on a measured test at 12:02 on 25 Dec 2026 (first
request after 28 idle minutes: 502 in 0.68s). Do not describe the site as always warm.

Decision (25 Dec 2026): no more time on this while traffic is zero. When real promotion starts, add a
free external pinger (UptimeRobot or equivalent) against https://movixa-app-wi76.onrender.com/api/ping
every five minutes, which does not depend on GitHub's scheduler. That needs an account, so it is a
deliberate step for that moment.

Budget note: the free plan allows 750 instance-hours a month; keeping the service awake around the
clock uses roughly 730, so it fits but leaves no room for a second service.
