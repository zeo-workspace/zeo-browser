# Security policy

Zeo Browser is a Chrome/Chromium extension: a side panel on the agent thread open in the Zeo
editor on the same machine. From it you can write to the thread, stop it and answer its
permission requests. A flaw in it can let a web page read that thread or act in it, so
reports are welcome and handled privately.

## Reporting a vulnerability

Use GitHub's **private vulnerability reporting** on this repository (Security tab →
*Report a vulnerability*). Please do not open a public issue for a security report. Include
the extension's version, the browser and its version, a reproduction and the impact. Expect
an acknowledgement within a few days.

A flaw in the native messaging host (`zeo-browser-host`) or in Zeo's devtools bridge is part
of the editor: report it at
[`zeo-workspace/zeo`](https://github.com/zeo-workspace/zeo/security) instead; say so if you
are unsure, and the report will be moved.

## Supported versions

Only the latest release is supported; fixes are not backported. Chrome and Chromium are the
only supported browsers (the Firefox build was removed in 0.3.0).

## What Zeo Browser guards, and what it does not

The side panel talks to Zeo through native messaging only: the browser starts
`zeo-browser-host`, which relays to Zeo's devtools bridge over a Unix socket. There is no TCP
port and no second socket. The extension has no `tabs` permission and never asks for
`<all_urls>` as a whole: it asks for one site (`<origin>/*`) at a time, from the **Pick
element** button in the side panel. A page's content reaches the thread only as an attachment you chose (a picked
element, a screenshot, a console or network recording) on a message you send.

The browser starts the host only for this extension's ID, the one the host manifest lists.
It does **not** guard against a process running as the same user, which can open the bridge
socket and claim to be the extension, and it does not make an attached page's content
trustworthy: text picked from a hostile page is still text the agent will read. The
[README's security model](README.md#security-model) has the detail.

## Supply chain

There is no store listing: the extension is built from this repository and loaded unpacked
(on Gentoo, `www-plugins/zeo-browser`). Dependencies are installed from the committed
lockfile (`npm ci`) and bundled at build time: the extension loads no code from the network.
