# Gathering data

Two tools do the reading. A person still decides what gets published.

Both read one page at a time from each site, follow the site's robots.txt, and stop if a site says no. They never sign in or work around a block.

## Check our sources

```
npm run sources:check
```

Reads the page behind every part and lists what no longer matches: years, price, part number, California (CARB) notes, changed documents and dead links. It never edits a listing.

- One part only: `npm run sources:check -- --item <slug>`
- After you fix or decide to leave a difference: `npm run sources:check -- --accept`. It stops repeating the ones it just showed you. They are kept in `content/source-check.json`.
- It can be wrong. Open the page before changing a listing.
- It cannot see changes inside a page that loads its fitment list later, and it lists pages it could not read so you can check them by hand.

## Draft a new part

```
npm run draft -- https://maker.example/part --category suspension --source manufacturer
```

Use `--source retailer` for a store that resells the part. The draft goes in `drafts/`, which is never published or committed.

1. The tool prints what it found and the line each fit came from. Compare those lines with the page.
2. Open the draft and replace everything marked `TODO`. Use `null` for anything the page does not say.
3. `npm run draft -- check <slug>` lists what is left.
4. `npm run draft -- approve <slug>` moves it to `content/items/`. It refuses while anything is missing or breaks a rule.

If the site blocks the tool, copy the page with [the bookmark](copy-a-page-for-claude.md), save the text as a file, and use it instead of the link:

```
npm run draft -- --file page.txt --category wheels --source manufacturer
```

Swaps are not drafted. They come from owners and need reading by hand.
