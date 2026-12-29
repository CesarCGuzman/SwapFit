# Adding a car

You only add files in `content/`. No code changes.

1. **Platform.** Copy `docs/templates/platform.json` to `content/platforms/<slug>.json`. Skip this if the car shares a platform we already have.
2. **Car.** Copy `docs/templates/vehicle.json` to `content/vehicles/<slug>.json`. One file covers one generation.
   - `vpic_models` is the name NHTSA uses, for example `MX-5` for the Miata. Look in `public/data/vehicles/<make>.json`.
   - `trims[].offered` lists each engine that trim came with, and for which years.
   - `factory_tires` fills the tire size calculator. Only list years you checked, and leave `load_index` as `null` if the source does not give it.
   - Put anything you could not confirm in `gaps`. It is shown on the page.
3. **Parts.** Copy one of the `item-*.json` templates to `content/items/<slug>.json`.
4. **Check it:** `npm run validate`. It tells you which file is wrong and why.
5. **Look at it:** `npm run dev`.

The file name must match the `slug` inside. If the make is missing from the picker, add it to `content/makes.json` and run `npm run vehicles:update`.

## Saying what a part fits

- `fits`: what the source says. Leave out `years`, `trims` or `engines` only if the source covers all of them. You can use `"platform"` instead of `"generation"` if the source covers every car on that platform.
- `does_not_fit`: a source or the design of the part rules it out.
- `unconfirmed`: versions people will ask about that the source does not mention. Add a `note`.
- Anything you do not mention shows as "Not confirmed". You never need to guess.

If these overlap, `does_not_fit` wins, then `unconfirmed`, then `fits`.

## Rules

- `null` means "not confirmed". Use it instead of guessing. An empty list `[]` means "we checked, there are none".
- Open every source yourself. If a site blocks Claude, use [Copy a page for Claude](copy-a-page-for-claude.md). Write the summary in your own words.
- `verified` needs an `oem` or `manufacturer` source. A store listing is `retailer`.
- `owner-confirmed` needs two owner sources with different `owner` labels and `"installed": true`. `reported` needs one.
- If a source disagrees, give it `"stance": "disputes"` and set the confidence to `disputed`.
- Only use photos you have permission for. Cover license plates and faces.
- Practice entries go in `content/samples/` with `"sample": true`. They show in `npm run dev` but never in the real site.

## Adding a build

Copy `docs/templates/build.json` to `content/builds/<slug>.json`.

- Only add a car whose owner said yes, to the parts list and to each photo. That is what `"permission": true` means.
- Use the name the owner chose. Leave out emails, full names, plates and home locations. Check photos for plates.
- Set `item` when we have a listing for the part, and leave the line out when we do not. If our listing says the part does not fit that car, the check fails, because one of the two is wrong.
- Write only what the owner told you. Use `null` for a size or rating they are not sure about.
- Photos go in `public/photos/` as `name.webp` and a smaller `name-sm.webp`.
