# WSL2 sandbox profile (government repositories, opt-in)

Offer this only when the user asks for it, or says the repository is a government client's or one they do not trust.
Never add it to a project on your own, and never merge it into `.claude/settings.json`.

## What it gives, and what it does not

**Native Windows has no Claude Code sandbox.** Commands run with the user's full rights, and so does a Remote Control
session driven from a phone. No setting changes that. The sandbox exists on Linux, macOS and WSL2 (not WSL1).

Inside WSL2 this profile:

- refuses to start without a working sandbox (`failIfUnavailable`) and ignores requests to run a command outside it;
- stops sandboxed commands reading the listed credential folders and the Windows drives under `/mnt`;
- limits their network to the listed hosts;
- denies the file tools the same folders through permission rules, and turns off bypass mode.

It does **not** sandbox the file tools, WebFetch, hooks, local MCP servers or anything a user types after `!`. The
sandbox covers Bash and the commands it starts; the rest follows permission rules only. It is not a container, it does
not protect the repository from the session working in it, and it does not replace server-side branch protection.
Ask the client in writing where code and data may go before any of this.

## Setup (the user runs these; they install software)

1. In an administrator PowerShell: `wsl --install -d Ubuntu`, then reboot and create the Linux user.
2. `wsl -l -v` must show `VERSION 2`.
3. In Ubuntu: `sudo apt-get update && sudo apt-get install bubblewrap socat jq git`.
4. Install Node and Claude Code inside Ubuntu (not the Windows ones) and sign in there.
5. Clone the repository into the Linux home (`~/work/<name>`), never under `/mnt/c`: the profile denies `/mnt`.
6. Recommended: stop WSL starting Windows programs, which would run outside the sandbox. Add to `/etc/wsl.conf`, then
   run `wsl --shutdown` from Windows:

   ```ini
   [interop]
   enabled = false
   appendWindowsPath = false
   ```

## Apply the profile

Copy `templates/shared/settings.wsl2-sandbox.json` from the plugin to `.claude/settings.local.json` in the WSL clone.
Use `settings.local.json`, which is per machine and not committed: in the committed file, `failIfUnavailable` would stop
Claude Code starting for anyone on native Windows. If a `settings.local.json` is already there, show the user both and
merge by hand: add the lists together and keep their other keys.

Then add only the hosts this project needs to `sandbox.network.allowedDomains` (its package registry, its test API).
Do not add production hosts.

## Check it before relying on it

In Claude Code inside WSL: `/sandbox` shows no missing dependency. Then ask for these three commands. An error or an
empty answer is right for each; none may print a file name or an address:

- `ls /mnt/c`
- `ls -A ~/.ssh` (says something only when that folder holds a file, `known_hosts` for example)
- `getent hosts example.com`

If one does, the profile is not active: stop and tell the user which one. An answer that starts with `Blocked:` comes
from the kit's own guard and says nothing about the sandbox. The guard refuses `cat ~/.ssh/known_hosts` and
`curl https://example.com` with or without it, so do not check with those.
