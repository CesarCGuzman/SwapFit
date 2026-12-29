# Copy a page for Claude

Some forums and stores block Claude but open fine in your browser. This bookmark copies the page you are looking at so you can paste it into the chat. It copies one page per click and sends nothing anywhere.

## Set it up once (Chrome or Edge)

1. Press Ctrl+Shift+O to open the bookmark manager.
2. Open the three-dot menu there and choose the option to add a new bookmark.
3. Name it `Copy for Claude`.
4. Paste this whole line as the URL, then save:

```
javascript:(()=>{const s=String(getSelection()).trim(),t=['Page: '+document.title,'Link: '+location.href,'Copied: '+new Date().toISOString().slice(0,10),'',s||document.body.innerText].join('\n'),ok=()=>alert('Copied '+t.length+' characters. Paste it to Claude.'),old=()=>{const a=document.createElement('textarea');a.value=t;document.body.append(a);a.select();const y=document.execCommand('copy');a.remove();y?ok():alert('Copy failed. Select the text and press Ctrl+C.')};navigator.clipboard?navigator.clipboard.writeText(t).then(ok,old):old()})()
```

If the bookmarks bar is hidden, press Ctrl+Shift+B.

## Use it

1. Open the thread and click `Copy for Claude`.
2. Paste into the chat with Ctrl+V.
3. For a thread with several pages, do the same on each page.

To copy only part of a page, select that part first. Text inside photos is not copied, so send a screenshot if a part number is only in a picture.

Do not use it on pages with private information, such as messages or account settings. Pasted posts are for research only: the site gets a link and a summary in our own words, never the post itself.
