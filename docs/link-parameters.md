# Link parameters

Another app can open Tuning Visualizer with a chord, a scale and a capo already
set by adding parameters to the address:

```text
https://tune.nrds.cz/?v=1&ch=C%23m7&cp=2
https://tune.nrds.cz/?v=1&rt=A&sc=minor
https://tune.nrds.cz/?v=1&tn=D.A.D.G.B.E&ch=Am7&rt=A&sc=minor&cp=2
```

## Chord, scale and capo

All of these are optional, and work in any combination.

| Parameter | Sets        | Value                                                              |
| --------- | ----------- | ------------------------------------------------------------------ |
| `ch`      | Chord       | A chord symbol: `Am7`, `F#`, `Bbmaj7`, `D/F#`. No type means major |
| `chs`     | Song chords | All chords of a song, separated by spaces: `Am F G`                |
| `rt`      | Scale root  | A note name: `A`, `Bb`, `F#`                                       |
| `sc`      | Scale       | A scale name in any letter case: `major`, `minor`, `dorian`        |
| `cp`      | Capo fret   | A whole number from `0` up to the number of frets on the board     |

- Note names are English: `B` is the note below `C`, and `Bb` the one below
  `B`. The app shows them in the user's own spelling, so `Bb` may appear as
  `A#`.
- Encode the values: `#` is `%23`, `+` is `%2B`, and a space is `%20`. A plain
  `#` ends the query, so `ch=C#m7` would be read as `C`.
- `ch` also turns the chord overlay on. The bass of a slash chord is ignored.
- With a capo above 0, `ch` is the shape played above the capo: `ch=Am&cp=2`
  highlights the notes of Bm. Without one, it is the chord that sounds.
- `chs` lists the chords above the board, up to 40, each a button that shows and
  plays it. They are shapes above the capo, also when the capo is moved later.
- In 24-TET, frets are quarter tones, so `cp=2` is one semitone.

A value that is unknown or malformed is skipped and the rest still apply. When
nothing in the link is valid, the app says so and changes nothing.

## Instrument

`v=1` is the version of the link format. The parameters below are the ones the
Share window writes.

| Parameter               | Sets                                                               |
| ----------------------- | ------------------------------------------------------------------ |
| `sys`                   | Tuning system: `12-TET` or `24-TET`                                |
| `str`                   | Number of strings, 4 to 8                                          |
| `fr`                    | Number of frets, 12 to 30                                          |
| `tn`                    | Open strings separated by dots, **from the top of the board down** |
| `sm`, `bm`, `nm`        | String and board styling, and the fret filter                      |
| `pn`, `pid`, `pv`, `pp` | A preset or custom tuning                                          |

- The board has the highest string at the top, so drop D on a guitar is
  `tn=E.B.G.D.A.D`. `tn=D.A.D.G.B.E` puts the low D at the top.
- A link that names any part of the instrument replaces all of it, with
  defaults for what is missing: 12-TET, 6 strings and 24 frets.
- A link without these parameters leaves the user's instrument and tuning as
  they are.
- `tn` on its own selects the preset with the same strings, if there is one.
- `fr` counts semitone frets. In 24-TET the board draws two quarter-tone frets for
  each, so `fr=12` gives 24.

## Following another page

A page that opens the app with `window.open` or a named link target can keep it
up to date. Don't use `noopener`, or the two can't reach each other.

1. The app sends `{ type: "tuning-visualizer:ready" }` to the page that opened
   it, once it has started and each time it is looked at again.
2. The page answers through `event.source`, now and after each change, with
   `{ type: "tuning-visualizer:link", query: "v=1&chs=Am+F&cp=3" }`.

`query` is the part of a link after the `?`, always complete: a capo or song
chords that are missing are removed. The chord on the board moves along when
the song is transposed. A different instrument or tuning reloads the app. An
answer that changes nothing is ignored, so what was set here stays.

Messages from any other page are ignored. Check `event.origin` on your side.

## Sharing from the app

Chord, scale and capo are only read from links. The Share window leaves them
out on purpose, because they are the user's own settings.

`rt` is also the parameter of training routine links. Those carry a long code
instead of a note name, which is how the app tells them apart.
