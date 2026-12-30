# ATP website demo

Every page of the ATP website, for GitHub Pages. Accounts, keys and payments are samples, because GitHub Pages cannot run
the server that handles them. The full website is a separate download, and its SETUP.md explains how to launch it.

## Put it online

1. Unzip this file on your computer. GitHub does not unzip files for you.
2. Create a new **public** repository at https://github.com/new, for example `atp`.
3. On its page choose "uploading an existing file", drag in everything from the unzipped folder, and choose Commit changes.
4. Open Settings, Pages. Under Source choose "Deploy from a branch", then `main` and `/ (root)`, and Save.
5. Wait up to 10 minutes, then open `https://YOURNAME.github.io/atp/`.

## What it is not for

GitHub does not allow Pages to run an online business or take passwords or card numbers. Sell keys from the full website on
its own host instead: https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits

Do not add passwords, API keys or the real server's `.env` file here. Everything in this repository is public.
